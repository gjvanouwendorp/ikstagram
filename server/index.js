import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { mkdir } from 'fs/promises';

import authRoutes from './routes/auth.js';
import categoriesRoutes from './routes/categories.js';
import postsRoutes from './routes/posts.js';
import adminPostsRoutes from './routes/admin/posts.js';
import adminMediaRoutes from './routes/admin/media.js';
import adminCategoriesRoutes from './routes/admin/categories.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

// Zorg dat de uploads-map bestaat
// Relatieve UPLOAD_DIR wordt opgelost t.o.v. de projectroot (parent van server/)
const PROJECT_ROOT = path.resolve(__dirname, '..');
const uploadDir = process.env.UPLOAD_DIR
  ? path.resolve(PROJECT_ROOT, process.env.UPLOAD_DIR)
  : path.join(__dirname, 'uploads');
await mkdir(uploadDir, { recursive: true });

app.use(cors());
app.use(express.json());

// Statische bestanden voor uploads
app.use('/uploads', express.static(uploadDir));

// Publieke routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/posts', postsRoutes);

// Admin-routes (vereisen JWT)
app.use('/api/admin/posts', adminPostsRoutes);
app.use('/api/admin/media', adminMediaRoutes);
app.use('/api/admin/categories', adminCategoriesRoutes);

app.listen(PORT, () => {
  console.log(`Server draait op poort ${PORT}`);
});
