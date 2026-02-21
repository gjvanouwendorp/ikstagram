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
import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../db/connection.js';

const execFileAsync = promisify(execFile);

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Pad naar Instagram-exportmap (relatief t.o.v. projectroot)
const EXPORT_DIR = path.resolve(__dirname, '../../imports/instagram-interactioncoder-2026-02-20-oKJAKOQI');
const POSTS_JSON  = path.join(EXPORT_DIR, 'your_instagram_activity/media/posts_1.json');
const REELS_JSON  = path.join(EXPORT_DIR, 'your_instagram_activity/media/reels.json');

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

// Genereer eerste frame van een video als posterafbeelding via ffmpeg
async function generatePoster(videoFilename) {
  const videoPath  = path.join(UPLOAD_DIR, videoFilename);
  const posterName = videoFilename.replace(/\.[^.]+$/, '') + '-poster.jpg';
  const posterPath = path.join(UPLOAD_DIR, posterName);

  await execFileAsync('ffmpeg', ['-i', videoPath, '-vframes', '1', '-q:v', '2', '-y', posterPath]);
  return posterName;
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

  // Bestaande import opruimen zodat re-import clean verloopt (media cascadet mee)
  console.log('Bestaande posts verwijderen…');
  await pool.query('DELETE FROM posts');

  const raw       = await readFile(POSTS_JSON, 'utf8');
  const posts     = JSON.parse(raw);
  const reelsRaw  = await readFile(REELS_JSON, 'utf8');
  const reels     = JSON.parse(reelsRaw);
  const allPosts  = [...posts, ...(reels.ig_reels_media ?? [])];

  console.log(`${posts.length} posts + ${reels.ig_reels_media?.length ?? 0} reels = ${allPosts.length} items gevonden.`);

  let imported = 0;
  let skipped  = 0;

  for (const igPost of allPosts) {
    const caption   = fixEncoding(igPost.title || igPost.media?.[0]?.title || '');
    const rawTs     = igPost.creation_timestamp ?? igPost.media?.[0]?.creation_timestamp;
    if (!rawTs) {
      console.warn(`  Post zonder timestamp overgeslagen: "${caption.slice(0, 40)}"`);
      skipped++;
      continue;
    }
    const createdAt = new Date(rawTs * 1000)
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

      const [mediaResult] = await pool.query(
        'INSERT INTO media (post_id, type, filename, sort_order, created_at) VALUES (?, ?, ?, ?, ?)',
        [postId, type, filename, sortOrder, createdAt]
      );

      if (type === 'video' && sortOrder === 0) {
        try {
          const posterName = await generatePoster(filename);
          await pool.query('UPDATE media SET poster_filename = ? WHERE id = ?', [posterName, mediaResult.insertId]);
        } catch (err) {
          console.warn(`  Posterframe mislukt voor ${filename}: ${err.message}`);
        }
      }

      sortOrder++;
    }

    imported++;
    if (imported % 10 === 0) console.log(`  ${imported}/${allPosts.length} items geïmporteerd…`);
  }

  console.log(`\nKlaar! ${imported} items geïmporteerd, ${skipped} overgeslagen.`);
  await pool.end();
}

main().catch(err => {
  console.error('Import mislukt:', err);
  process.exit(1);
});
