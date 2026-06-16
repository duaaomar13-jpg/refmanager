const express = require('express');
const { pool } = require('../db');
const router = express.Router();

router.get('/', async (req, res) => {
  const result = await pool.query(
    `SELECT l.*, COUNT(lr.reference_id)::int as ref_count
     FROM libraries l
     LEFT JOIN library_references lr ON lr.library_id = l.id
     GROUP BY l.id ORDER BY l.created_at`
  );
  res.json(result.rows);
});

router.post('/', async (req, res) => {
  const { name } = req.body;
  const result = await pool.query(
    'INSERT INTO libraries (name) VALUES ($1) RETURNING *',
    [name]
  );
  res.status(201).json({ ...result.rows[0], ref_count: 0 });
});

router.delete('/:id', async (req, res) => {
  await pool.query('DELETE FROM libraries WHERE id=$1', [req.params.id]);
  res.json({ success: true });
});

router.put('/:id/references/:refId', async (req, res) => {
  await pool.query(
    'INSERT INTO library_references (library_id, reference_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
    [req.params.id, req.params.refId]
  );
  res.json({ success: true });
});

router.delete('/:id/references/:refId', async (req, res) => {
  await pool.query(
    'DELETE FROM library_references WHERE library_id=$1 AND reference_id=$2',
    [req.params.id, req.params.refId]
  );
  res.json({ success: true });
});

router.get('/:id/references', async (req, res) => {
  const result = await pool.query(
    'SELECT reference_id FROM library_references WHERE library_id=$1',
    [req.params.id]
  );
  res.json(result.rows.map(r => r.reference_id));
});

module.exports = router;
