const express = require('express');
const multer = require('multer');
const { pool } = require('../db');
const { extractPDFMetadata } = require('../utils/pdfExtract');
const { formatCitation } = require('../utils/citations');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

// List all references
router.get('/', async (req, res) => {
  const { library } = req.query;
  let query, params;

  if (library) {
    query = `
      SELECT r.*, p.filename, p.size
      FROM references_table r
      LEFT JOIN pdfs p ON p.reference_id = r.id
      JOIN library_references lr ON lr.reference_id = r.id
      WHERE lr.library_id = $1
      ORDER BY r.created_at DESC
    `;
    params = [library];
  } else {
    query = `
      SELECT r.*, p.filename, p.size
      FROM references_table r
      LEFT JOIN pdfs p ON p.reference_id = r.id
      ORDER BY r.created_at DESC
    `;
    params = [];
  }

  const result = await pool.query(query, params);
  res.json(result.rows);
});

// Get single reference
router.get('/:id', async (req, res) => {
  const result = await pool.query(
    `SELECT r.*, p.filename, p.size
     FROM references_table r
     LEFT JOIN pdfs p ON p.reference_id = r.id
     WHERE r.id = $1`,
    [req.params.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
  res.json(result.rows[0]);
});

// Extract metadata from a PDF without saving it
router.post('/extract', upload.single('pdf'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No PDF uploaded' });
  const meta = await extractPDFMetadata(req.file.buffer);
  res.json({ ...meta, filename: req.file.originalname });
});

// Upload PDF and create reference
router.post('/', upload.single('pdf'), async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let meta = { title: null, authors: null, year: null, doi: null };
    if (req.file) {
      meta = await extractPDFMetadata(req.file.buffer);
    }

    const body = req.body;
    const title = body.title || meta.title;
    const authors = body.authors || meta.authors;
    const year = body.year ? parseInt(body.year) : meta.year;
    const doi = body.doi || meta.doi;

    const refResult = await client.query(
      `INSERT INTO references_table (title, authors, year, journal, volume, issue, pages, doi, url, publisher, tags)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [title, authors, year, body.journal || null, body.volume || null, body.issue || null,
       body.pages || null, doi, body.url || null, body.publisher || null,
       body.tags ? body.tags.split(',').map(t => t.trim()) : []]
    );

    const ref = refResult.rows[0];

    if (req.file) {
      await client.query(
        `INSERT INTO pdfs (reference_id, filename, data, size) VALUES ($1,$2,$3,$4)`,
        [ref.id, req.file.originalname, req.file.buffer, req.file.size]
      );
    }

    await client.query('COMMIT');
    res.status(201).json(ref);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// Update reference metadata
router.put('/:id', async (req, res) => {
  const { title, authors, year, journal, volume, issue, pages, doi, url, publisher, tags } = req.body;
  const result = await pool.query(
    `UPDATE references_table SET title=$1,authors=$2,year=$3,journal=$4,volume=$5,issue=$6,pages=$7,doi=$8,url=$9,publisher=$10,tags=$11
     WHERE id=$12 RETURNING *`,
    [title, authors, year ? parseInt(year) : null, journal, volume, issue, pages, doi, url, publisher,
     tags ? (Array.isArray(tags) ? tags : tags.split(',').map(t => t.trim())) : [],
     req.params.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
  res.json(result.rows[0]);
});

// Delete reference
router.delete('/:id', async (req, res) => {
  await pool.query('DELETE FROM references_table WHERE id=$1', [req.params.id]);
  res.json({ success: true });
});

// Get PDF binary
router.get('/:id/pdf', async (req, res) => {
  const result = await pool.query('SELECT filename, data FROM pdfs WHERE reference_id=$1', [req.params.id]);
  if (!result.rows.length) return res.status(404).json({ error: 'No PDF' });
  const { filename, data } = result.rows[0];
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  res.send(data);
});

// Get citation
router.get('/:id/citation', async (req, res) => {
  const { style = 'APA7' } = req.query;
  const result = await pool.query('SELECT * FROM references_table WHERE id=$1', [req.params.id]);
  if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
  const citation = formatCitation(result.rows[0], style);
  res.json(citation);
});

// Add/update tags
router.patch('/:id/tags', async (req, res) => {
  const { tags } = req.body;
  const result = await pool.query(
    'UPDATE references_table SET tags=$1 WHERE id=$2 RETURNING *',
    [tags, req.params.id]
  );
  res.json(result.rows[0]);
});

module.exports = router;
