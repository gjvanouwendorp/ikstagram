import { Router } from 'express';
import pool from '../../db/connection.js';
import requireAuth from '../../middleware/requireAuth.js';

const router = Router();
router.use(requireAuth);

// GET /api/admin/posts
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        p.id,
        p.caption,
        p.is_published,
        p.category_id,
        p.created_at,
        (SELECT filename         FROM media WHERE post_id = p.id ORDER BY sort_order LIMIT 1) AS cover_filename,
        (SELECT type             FROM media WHERE post_id = p.id ORDER BY sort_order LIMIT 1) AS cover_type,
        (SELECT poster_filename  FROM media WHERE post_id = p.id ORDER BY sort_order LIMIT 1) AS cover_poster
      FROM posts p
      ORDER BY p.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Serverfout' });
  }
});

// POST /api/admin/posts
router.post('/', async (req, res) => {
  const { caption, category_id, is_published = 1 } = req.body;
  if (!caption) return res.status(400).json({ error: 'Caption is verplicht' });
  try {
    const [result] = await pool.query(
      'INSERT INTO posts (caption, category_id, is_published) VALUES (?, ?, ?)',
      [caption, category_id || null, is_published]
    );
    const [[post]] = await pool.query('SELECT * FROM posts WHERE id = ?', [result.insertId]);
    res.status(201).json(post);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Serverfout' });
  }
});

// PUT /api/admin/posts/:id
router.put('/:id', async (req, res) => {
  const { caption, category_id, is_published } = req.body;
  try {
    const [result] = await pool.query(
      'UPDATE posts SET caption = ?, category_id = ?, is_published = ? WHERE id = ?',
      [caption, category_id || null, is_published ?? 1, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Post niet gevonden' });
    const [[post]] = await pool.query('SELECT * FROM posts WHERE id = ?', [req.params.id]);
    res.json(post);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Serverfout' });
  }
});

// DELETE /api/admin/posts/:id
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM posts WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Post niet gevonden' });
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Serverfout' });
  }
});

export default router;
