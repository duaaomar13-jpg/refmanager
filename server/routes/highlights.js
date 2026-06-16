const express = require('express');
const { pool } = require('../db');
const router = express.Router();

router.get('/reference/:refId', async (req, res) => {
  const result = await pool.query(
    `SELECT h.*, n.id as note_id, n.content as note_content
     FROM highlights h
     LEFT JOIN notes n ON n.highlight_id = h.id
     WHERE h.reference_id = $1
     ORDER BY h.page_number, h.created_at`,
    [req.params.refId]
  );
  // Group notes under highlights
  const map = {};
  for (const row of result.rows) {
    if (!map[row.id]) {
      map[row.id] = { ...row, notes: [] };
      delete map[row.id].note_id;
      delete map[row.id].note_content;
    }
    if (row.note_id) {
      map[row.id].notes.push({ id: row.note_id, content: row.note_content });
    }
  }
  res.json(Object.values(map));
});

router.post('/', async (req, res) => {
  const { reference_id, text, page_number, position_data, color } = req.body;
  const result = await pool.query(
    `INSERT INTO highlights (reference_id, text, page_number, position_data, color)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [reference_id, text, page_number, position_data ? JSON.stringify(position_data) : null, color || '#fef08a']
  );
  res.status(201).json({ ...result.rows[0], notes: [] });
});

router.put('/:id', async (req, res) => {
  const { color } = req.body;
  const result = await pool.query(
    'UPDATE highlights SET color=$1 WHERE id=$2 RETURNING *',
    [color, req.params.id]
  );
  res.json(result.rows[0]);
});

router.delete('/:id', async (req, res) => {
  await pool.query('DELETE FROM highlights WHERE id=$1', [req.params.id]);
  res.json({ success: true });
});

module.exports = router;
