#!/usr/bin/env node
/**
 * Heuristic helper: lists likely React route and navigation files under src/.
 * It does NOT determine the authoritative route table; inspect router config manually.
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(process.argv[2] || 'src');
const extensions = new Set(['.js', '.jsx', '.ts', '.tsx']);
const ignored = new Set(['node_modules', 'dist', 'build', '.git', 'coverage']);
const matches = [];

async function walk(directory) {
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch { return; }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!ignored.has(entry.name)) await walk(path.join(directory, entry.name));
      continue;
    }
    const file = path.join(directory, entry.name);
    if (!extensions.has(path.extname(entry.name))) continue;
    const source = await readFile(file, 'utf8').catch(() => '');
    const signals = [];
    if (/createBrowserRouter|BrowserRouter|HashRouter|Routes\s*>|<Route\b|useRoutes\s*\(/.test(source)) signals.push('router');
    if (/Link\s+to=|NavLink\s+to=|navigate\s*\(|window\.location/.test(source)) signals.push('navigation');
    if (/(^|\/)(pages?|views?)(\/|$)/i.test(file)) signals.push('pages/views path');
    if (signals.length) matches.push({ file: path.relative(process.cwd(), file), signals });
  }
}

await walk(root);
console.log('Heuristic route/navigation candidates (verify against actual router configuration):');
for (const item of matches) console.log(`- ${item.file}: ${item.signals.join(', ')}`);
if (!matches.length) console.log('No candidates found. Inspect the app entry point and routing setup manually.');
