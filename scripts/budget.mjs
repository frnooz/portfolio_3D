// Budget JS des pages 2D : pour chacune, tout le JS atteignable depuis son HTML (imports statiques
// ET dynamiques), librairies comprises, mesuré en gzip. Échoue au-delà de 80 Ko.
// Usage : npm run build && node scripts/budget.mjs
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { PAGES } from './serve.mjs';

const LIMIT = 80 * 1024;
const dist = resolve(import.meta.dirname, '../dist');
const manifest = JSON.parse(readFileSync(resolve(dist, '.vite/manifest.json'), 'utf8'));

/** Entrées du manifeste atteignables depuis `key`. */
function reach(key, seen = new Set()) {
  const entry = manifest[key];
  if (!entry || seen.has(key)) return seen;
  seen.add(key);
  for (const k of [...(entry.imports ?? []), ...(entry.dynamicImports ?? [])]) reach(k, seen);
  return seen;
}

let over = false;
for (const page of PAGES) {
  // les scripts écrits dans le HTML livré (les pages qui partagent un script n'ont pas d'entrée au manifeste)
  const html = readFileSync(resolve(dist, `${page}index.html`), 'utf8');
  const scripts = [...html.matchAll(/<script[^>]*\ssrc="(?:\.\.?\/)?([^"]+)"/g)].map((m) => m[1]);
  if (!scripts.length) throw new Error(`aucun script trouvé dans /${page}`);
  const files = new Set(scripts);
  for (const key in manifest) if (scripts.includes(manifest[key].file)) for (const k of reach(key)) if (manifest[k].file.endsWith('.js')) files.add(manifest[k].file);
  const total = [...files].reduce((n, f) => n + gzipSync(readFileSync(resolve(dist, f)), { level: 9 }).length, 0);
  over ||= total > LIMIT;
  console.log(`${(total / 1024).toFixed(1).padStart(6)} Ko  /${page}  (${files.size} fichiers, limite ${LIMIT / 1024} Ko)`);
}
if (over) {
  console.error('Budget JS dépassé.');
  process.exit(1);
}
