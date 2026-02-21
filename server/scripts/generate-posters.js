/**
 * generate-posters.js
 *
 * Zoekt in de DB welke posts als eerste media-item een video hebben zonder
 * posterframe, genereert het eerste frame via ffmpeg en slaat de filename
 * op in het veld poster_filename van de media-tabel.
 *
 * Vereiste: ffmpeg moet beschikbaar zijn in $PATH.
 *
 * Uitvoeren:
 *   node --env-file=../.env server/scripts/generate-posters.js
 * of vanuit de server-map:
 *   node --env-file=../../.env scripts/generate-posters.js
 */

import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import pool from '../db/connection.js';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(__dirname, '..', 'uploads');

async function generatePoster(videoFilename) {
  const videoPath  = path.join(UPLOAD_DIR, videoFilename);
  const posterName = videoFilename.replace(/\.[^.]+$/, '') + '-poster.jpg';
  const posterPath = path.join(UPLOAD_DIR, posterName);

  if (!existsSync(videoPath)) {
    throw new Error(`Videobestand niet gevonden: ${videoPath}`);
  }

  // -vframes 1  → alleen het eerste frame
  // -q:v 2      → hoge JPEG-kwaliteit (schaal 1–31, lager = beter)
  // -y          → overschrijf zonder te vragen
  await execFileAsync('ffmpeg', [
    '-i', videoPath,
    '-vframes', '1',
    '-q:v', '2',
    '-y',
    posterPath,
  ]);

  return posterName;
}

async function main() {
  // Haal alle video-media op die:
  //   1. het eerste item van hun post zijn (sort_order = 0)
  //   2. nog geen posterframe hebben (poster_filename IS NULL)
  const [rows] = await pool.query(`
    SELECT m.id, m.filename, m.post_id
    FROM   media m
    WHERE  m.type        = 'video'
      AND  m.sort_order  = 0
      AND  m.poster_filename IS NULL
    ORDER  BY m.id
  `);

  if (rows.length === 0) {
    console.log('Geen video\'s gevonden die een posterframe missen. Klaar.');
    await pool.end();
    return;
  }

  console.log(`${rows.length} video('s) gevonden zonder posterframe.\n`);

  let ok = 0;
  let failed = 0;

  for (const row of rows) {
    process.stdout.write(`  [post ${row.post_id}] ${row.filename} → `);
    try {
      const posterName = await generatePoster(row.filename);
      await pool.query(
        'UPDATE media SET poster_filename = ? WHERE id = ?',
        [posterName, row.id]
      );
      console.log(`${posterName} ✓`);
      ok++;
    } catch (err) {
      console.log(`FOUT: ${err.message}`);
      failed++;
    }
  }

  console.log(`\nKlaar. ${ok} posterframe(s) gegenereerd, ${failed} mislukt.`);
  await pool.end();
}

main().catch(err => {
  console.error('Script mislukt:', err);
  process.exit(1);
});
