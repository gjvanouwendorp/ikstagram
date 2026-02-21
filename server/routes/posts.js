import { Router } from 'express';
import pool from '../db/connection.js';

const router = Router();

// GET /api/posts?category=slug
router.get('/', async (req, res) => {
  try {
    let query = `
      SELECT
        p.id,
        p.caption,
        p.created_at,
        p.updated_at,
        c.slug  AS category_slug,
        c.name  AS category_name,
        (SELECT COUNT(*)       FROM media WHERE post_id = p.id)                              AS media_count,
        (SELECT filename       FROM media WHERE post_id = p.id ORDER BY sort_order LIMIT 1) AS cover_filename,
        (SELECT type           FROM media WHERE post_id = p.id ORDER BY sort_order LIMIT 1) AS cover_type,
        (SELECT poster_filename FROM media WHERE post_id = p.id ORDER BY sort_order LIMIT 1) AS cover_poster
      FROM posts p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_published = 1
    `;
    const params = [];
    if (req.query.category) {
      query += ' AND c.slug = ?';
      params.push(req.query.category);
    }
    query += ' ORDER BY p.created_at DESC';

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Serverfout' });
  }
});

// GET /api/posts/:id
router.get('/:id', async (req, res) => {
  try {
    const [[post]] = await pool.query(
      `SELECT
         p.id, p.caption, p.created_at, p.updated_at,
         c.slug AS category_slug, c.name AS category_name
       FROM posts p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = ? AND p.is_published = 1`,
      [req.params.id]
    );
    if (!post) return res.status(404).json({ error: 'Post niet gevonden' });

    const [media] = await pool.query(
      'SELECT id, type, filename, poster_filename, sort_order FROM media WHERE post_id = ? ORDER BY sort_order ASC',
      [post.id]
    );
    res.json({ ...post, media });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Serverfout' });
  }
});

export default router;
