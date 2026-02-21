import { Router } from 'express';
import { unlink } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../../db/connection.js';
import requireAuth from '../../middleware/requireAuth.js';
import upload from '../../middleware/upload.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = Router();
router.use(requireAuth);

// POST /api/admin/media
router.post('/', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Geen bestand ontvangen' });

  const { post_id, sort_order = 0 } = req.body;
  if (!post_id) return res.status(400).json({ error: 'post_id is verplicht' });

  const ext = path.extname(req.file.originalname).toLowerCase();
  const type = ['.mp4', '.mov', '.avi', '.webm'].includes(ext) ? 'video' : 'photo';

  try {
    const [result] = await pool.query(
      'INSERT INTO media (post_id, type, filename, sort_order) VALUES (?, ?, ?, ?)',
      [post_id, type, req.file.filename, sort_order]
    );
    const [[media]] = await pool.query('SELECT * FROM media WHERE id = ?', [result.insertId]);
    res.status(201).json(media);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Serverfout' });
  }
});

// DELETE /api/admin/media/:id
router.delete('/:id', async (req, res) => {
  try {
    const [[media]] = await pool.query('SELECT * FROM media WHERE id = ?', [req.params.id]);
    if (!media) return res.status(404).json({ error: 'Media niet gevonden' });

    await pool.query('DELETE FROM media WHERE id = ?', [req.params.id]);

    const uploadDir = process.env.UPLOAD_DIR
      ? path.resolve(process.env.UPLOAD_DIR)
      : path.join(__dirname, '..', '..', 'uploads');

    try {
      await unlink(path.join(uploadDir, media.filename));
      if (media.poster_filename) {
        await unlink(path.join(uploadDir, media.poster_filename));
      }
    } catch {
      // Bestand al verwijderd — geen fout gooien
    }

    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Serverfout' });
  }
});

// PATCH /api/admin/media/:id/order
router.patch('/:id/order', async (req, res) => {
  const { sort_order } = req.body;
  if (sort_order === undefined) return res.status(400).json({ error: 'sort_order is verplicht' });
  try {
    const [result] = await pool.query(
      'UPDATE media SET sort_order = ? WHERE id = ?',
      [sort_order, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Media niet gevonden' });
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Serverfout' });
  }
});

export default router;
