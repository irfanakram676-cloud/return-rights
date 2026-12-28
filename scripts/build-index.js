// Writes data/index.json, which maps every country code to the file with its rules.
// Run it with: npm run index

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const folder = new URL('../data/', import.meta.url);

/** Reads the country files and returns { "AT": "eu", "AU": "au", ... } sorted by code. */
export function buildIndex() {
  const entries = [];
  for (const file of readdirSync(folder)) {
    if (!file.endsWith('.json') || file === 'index.json') continue;
    const rules = JSON.parse(readFileSync(new URL(file, folder), 'utf8'));
    for (const code of rules.countries) entries.push([code, file.replace('.json', '')]);
  }
  return Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : 1)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const index = buildIndex();
  writeFileSync(new URL('index.json', folder), `${JSON.stringify(index, null, 2)}\n`);
  console.log(`data/index.json now lists ${Object.keys(index).length} countries.`);
}
