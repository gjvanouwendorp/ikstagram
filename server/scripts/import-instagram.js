/**
 * Import-script: Instagram-export → MySQL
 *
 * Leest your_instagram_activity/media/posts_1.json en importeert
 * alle posts + media in de iksta-database. Mediabestanden worden
 * gekopieerd naar server/uploads/.
 *
 * Uitvoeren: node server/scripts/import-instagram.js
 * (vanuit de root van het project, nadat .env is ingevuld)
 */

import 'dotenv/config';
import { readFile, copyFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../db/connection.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Pad naar Instagram-exportmap (relatief t.o.v. projectroot)
const EXPORT_DIR = path.resolve(__dirname, '../../imports/instagram-interactioncoder-2026-02-20-oKJAKOQI');
const POSTS_JSON  = path.join(EXPORT_DIR, 'your_instagram_activity/media/posts_1.json');

const UPLOAD_DIR  = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(__dirname, '..', 'uploads');

// Instagram-exports bevatten soms mojibake: UTF-8 geïnterpreteerd als Latin-1
function fixEncoding(str) {
  try {
    return Buffer.from(str, 'latin1').toString('utf8');
  } catch {
    return str;
  }
}

// Bepaal categorie op basis van caption (simpele heuristiek, aanpasbaar)
const KADETT_KEYWORDS = [
  'kadett', 'opel', 'weld', 'rust', 'filler', 'bodywork', 'paint',
  'restore', 'restoration', 'chassis', 'motor', 'engine', 'gearbox',
  'brake', 'suspension', 'classic car',
];
const KLIMMEN_KEYWORDS = ['climb', 'boulder', 'fontainebleau', 'mallorca', 'dws', 'toprope', 'bouldering'];
const MAKER_KEYWORDS   = ['raspberry', 'node', 'arduino', 'installation', 'coding', 'maker', 'expo'];

async function detectCategoryId(caption) {
  const lower = caption.toLowerCase();
  if (KADETT_KEYWORDS.some(k => lower.includes(k)))  return getCategoryId('kadett');
  if (KLIMMEN_KEYWORDS.some(k => lower.includes(k))) return getCategoryId('klimmen');
  if (MAKER_KEYWORDS.some(k => lower.includes(k)))   return getCategoryId('maker');
  return getCategoryId('overig');
}

const categoryCache = {};
async function getCategoryId(slug) {
  if (categoryCache[slug]) return categoryCache[slug];
  const [[row]] = await pool.query('SELECT id FROM categories WHERE slug = ?', [slug]);
  categoryCache[slug] = row?.id ?? null;
  return categoryCache[slug];
}

async function main() {
  await mkdir(UPLOAD_DIR, { recursive: true });

  const raw   = await readFile(POSTS_JSON, 'utf8');
  const posts = JSON.parse(raw);

  console.log(`${posts.length} posts gevonden in de export.`);

  let imported = 0;
  let skipped  = 0;

  for (const igPost of posts) {
    const caption    = fixEncoding(igPost.title || '');
    const createdAt  = new Date(igPost.creation_timestamp * 1000)
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ');

    const categoryId = await detectCategoryId(caption);

    // Post aanmaken
    const [result] = await pool.query(
      'INSERT INTO posts (caption, category_id, is_published, created_at, updated_at) VALUES (?, ?, 1, ?, ?)',
      [caption, categoryId, createdAt, createdAt]
    );
    const postId = result.insertId;

    // Media verwerken
    let sortOrder = 0;
    for (const igMedia of igPost.media ?? []) {
      const srcPath = path.join(EXPORT_DIR, igMedia.uri);

      if (!existsSync(srcPath)) {
        console.warn(`  Bestand niet gevonden, overgeslagen: ${igMedia.uri}`);
        skipped++;
        continue;
      }

      const ext      = path.extname(igMedia.uri).toLowerCase();
      const type     = ['.mp4', '.mov', '.avi', '.webm'].includes(ext) ? 'video' : 'photo';
      const filename = `ig-${igMedia.creation_timestamp}-${sortOrder}${ext}`;
      const destPath = path.join(UPLOAD_DIR, filename);

      await copyFile(srcPath, destPath);

      await pool.query(
        'INSERT INTO media (post_id, type, filename, sort_order, created_at) VALUES (?, ?, ?, ?, ?)',
        [postId, type, filename, sortOrder, createdAt]
      );

      sortOrder++;
    }

    imported++;
    if (imported % 10 === 0) console.log(`  ${imported}/${posts.length} posts geïmporteerd…`);
  }

  console.log(`\nKlaar! ${imported} posts geïmporteerd, ${skipped} mediabestanden overgeslagen.`);
  await pool.end();
}

main().catch(err => {
  console.error('Import mislukt:', err);
  process.exit(1);
});
