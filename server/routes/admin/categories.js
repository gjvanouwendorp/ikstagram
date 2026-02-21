import { Router } from 'express';
import pool from '../../db/connection.js';
import requireAuth from '../../middleware/requireAuth.js';

const router = Router();
router.use(requireAuth);

// GET /api/admin/categories
router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories ORDER BY sort_order ASC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Serverfout' });
  }
});

// POST /api/admin/categories
router.post('/', async (req, res) => {
  const { slug, name, sort_order = 0 } = req.body;
  if (!slug || !name) return res.status(400).json({ error: 'slug en name zijn verplicht' });
  try {
    const [result] = await pool.query(
      'INSERT INTO categories (slug, name, sort_order) VALUES (?, ?, ?)',
      [slug, name, sort_order]
    );
    const [[cat]] = await pool.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    res.status(201).json(cat);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Slug bestaat al' });
    console.error(err);
    res.status(500).json({ error: 'Serverfout' });
  }
});

// PUT /api/admin/categories/:id
router.put('/:id', async (req, res) => {
  const { slug, name, sort_order } = req.body;
  try {
    const [result] = await pool.query(
      'UPDATE categories SET slug = ?, name = ?, sort_order = ? WHERE id = ?',
      [slug, name, sort_order ?? 0, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Categorie niet gevonden' });
    const [[cat]] = await pool.query('SELECT * FROM categories WHERE id = ?', [req.params.id]);
    res.json(cat);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Slug bestaat al' });
    console.error(err);
    res.status(500).json({ error: 'Serverfout' });
  }
});

export default router;
