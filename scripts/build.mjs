// Genererar precache.js (filerna som service workern sparar för offline-läge)
// och skriver in versionen i sw.js.
// Kör: npm run build
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ur = (mapp, slut) => readdirSync(join(root, mapp)).filter((f) => f.endsWith(slut)).map((f) => `${mapp}/${f}`);

const filer = [
  'index.html',
  'manifest.webmanifest',
  ...ur('css', '.css'),
  ...ur('js', '.js'),
  ...ur('data', '.json'),
  ...ur('icons', ''),
  ...ur('fonts', '.woff2'),
].sort();

const hash = createHash('sha256');
for (const f of filer) hash.update(f).update(readFileSync(join(root, f)));
const version = hash.digest('hex').slice(0, 12);

writeFileSync(
  join(root, 'precache.js'),
  `// Genererad av scripts/build.mjs, redigera inte för hand.\nself.PRECACHE_FILES = ${JSON.stringify(filer, null, 2)};\n`,
);

const swPath = join(root, 'sw.js');
const sw = readFileSync(swPath, 'utf8');
if (!/const VERSION = '[^']*';/.test(sw)) throw new Error('sw.js saknar raden const VERSION');
writeFileSync(swPath, sw.replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`));

console.log(`${filer.length} filer i precache, version ${version}`);
