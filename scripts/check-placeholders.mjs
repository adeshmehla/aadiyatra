import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TARGET_DIRS = ['src', 'server', 'api'];
const PLACEHOLDER_REGEX = /\[\[[A-Z0-9_]+\]\]/g;
const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.mjs', '.jsx', '.css', '.html']);

function walk(dir, found = []) {
  if (!fs.existsSync(dir)) return found;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, found);
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      const content = fs.readFileSync(full, 'utf8');
      const matches = content.match(PLACEHOLDER_REGEX);
      if (matches) {
        found.push({ file: path.relative(ROOT, full), matches: [...new Set(matches)] });
      }
    }
  }
  return found;
}

const hits = TARGET_DIRS.flatMap(d => walk(path.join(ROOT, d)));
if (hits.length > 0) {
  console.error('❌ Build blocked — unresolved [[PLACEHOLDER]] literals found in source:');
  for (const h of hits) {
    console.error(`  - ${h.file}: ${h.matches.join(', ')}`);
  }
  process.exit(1);
}
console.log('✓ No [[PLACEHOLDER]] literals in production source.');
