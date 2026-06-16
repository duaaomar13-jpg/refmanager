const express = require('express');
const { pool } = require('../db');
const router = express.Router();

router.get('/reference/:refId', async (req, res) => {
  const result = await pool.query(
    'SELECT * FROM notes WHERE reference_id=$1 AND highlight_id IS NULL ORDER BY created_at DESC',
    [req.params.refId]
  );
  res.json(result.rows);
});

router.post('/', async (req, res) => {
  const { reference_id, highlight_id, content } = req.body;
  const result = await pool.query(
    'INSERT INTO notes (reference_id, highlight_id, content) VALUES ($1,$2,$3) RETURNING *',
    [reference_id, highlight_id || null, content]
  );
  res.status(201).json(result.rows[0]);
});

router.put('/:id', async (req, res) => {
  const { content } = req.body;
  const result = await pool.query(
    'UPDATE notes SET content=$1 WHERE id=$2 RETURNING *',
    [content, req.params.id]
  );
  res.json(result.rows[0]);
});

router.delete('/:id', async (req, res) => {
  await pool.query('DELETE FROM notes WHERE id=$1', [req.params.id]);
  res.json({ success: true });
});

module.exports = router;
