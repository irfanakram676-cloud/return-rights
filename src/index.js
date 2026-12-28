// The version for Node. It reads the country files from data/.
// In a browser, use src/core.js and load the country file yourself (see index.html).

import { readFileSync } from 'node:fs';
import { applyRules, countryCode, countryName } from './core.js';

export { toText } from './text.js';

const read = (file) =>
  JSON.parse(readFileSync(new URL(`../data/${file}.json`, import.meta.url), 'utf8'));

const index = read('index');
const loaded = new Map();

/** The raw rules for a country, as written in data/. */
export function rulesFor(country) {
  const file = index[countryCode(country)];
  if (!file) {
    throw new RangeError(
      `No rules for "${country}" yet. Codes look like DE, GB or AU. To add a country, see CONTRIBUTING.md.`,
    );
  }
  if (!loaded.has(file)) loaded.set(file, read(file));
  return loaded.get(file);
}

/** What the law gives a customer in this country, with the last day worked out. */
export function check(order) {
  return applyRules(rulesFor(order?.country), order);
}

/** Every covered country as { code, name }, sorted by name. */
export function countries() {
  return Object.keys(index)
    .map((code) => ({ code, name: countryName(code) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
}
