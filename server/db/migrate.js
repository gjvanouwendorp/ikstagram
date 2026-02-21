import 'dotenv/config';
import { readdir, readFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from './connection.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(__dirname, 'migrations');

async function migrate() {
  const files = (await readdir(migrationsDir))
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    console.log(`Migratie uitvoeren: ${file}`);
    const sql = await readFile(path.join(migrationsDir, file), 'utf8');
    // Splits op puntkomma, filter lege statements en opmerkingen-only regels
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s && !s.startsWith('--'));
    for (const statement of statements) {
      await pool.query(statement);
    }
    console.log(`✓ ${file}`);
  }

  console.log('Alle migraties voltooid.');
  await pool.end();
}

migrate().catch(err => {
  console.error('Migratie mislukt:', err);
  process.exit(1);
});
