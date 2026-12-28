// Checks every country file, so a mistake shows up in the pull request with a clear message.

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildIndex } from '../scripts/build-index.js';
import { countryName, parseDate } from '../src/core.js';

const folder = new URL('../data/', import.meta.url);
const readJson = (file) => JSON.parse(readFileSync(new URL(file, folder), 'utf8'));
const files = readdirSync(folder).filter((file) => file.endsWith('.json') && file !== 'index.json');

const TOPICS = ['changedMind', 'faulty', 'late'];
const FILE_FIELDS = ['name', 'countries', 'reviewed', ...TOPICS];
const RULE_FIELDS = [
  'right', 'days', 'years', 'minimum', 'movesToWeekday', 'fullRefundDays', 'action',
  'limit', 'summary', 'notes', 'notCovered', 'sources',
];

const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isWhole = (value) => Number.isInteger(value) && value > 0;

function checkRule(rule, where) {
  for (const field of Object.keys(rule)) {
    assert.ok(RULE_FIELDS.includes(field), `${where} has an unknown field "${field}"`);
  }
  assert.equal(typeof rule.right, 'boolean', `${where} needs "right": true or false`);
  assert.ok(isText(rule.summary) && rule.summary.endsWith('.'), `${where} needs a "summary" sentence`);
  assert.ok(Array.isArray(rule.notes) && rule.notes.every(isText), `${where} needs a "notes" list (it can be empty)`);

  assert.ok(!(rule.days && rule.years), `${where} can have "days" or "years", not both`);
  for (const field of ['days', 'years', 'fullRefundDays']) {
    if (field in rule) assert.ok(isWhole(rule[field]), `${where} "${field}" must be a whole number above 0`);
  }
  if (rule.right && !rule.days && !rule.years) {
    assert.ok(isText(rule.limit), `${where} needs "days", "years" or a "limit" that says how long it lasts`);
  }
  if (rule.notCovered) {
    assert.ok(rule.notCovered.length > 0 && rule.notCovered.every(isText), `${where} "notCovered" must list items`);
  }

  assert.ok(rule.sources?.length > 0, `${where} needs at least one source`);
  for (const source of rule.sources) {
    assert.ok(isText(source.title), `${where} has a source without a title`);
    assert.ok(source.url?.startsWith('https://'), `${where} source "${source.title}" needs an https link`);
  }
}

for (const file of files) {
  test(`data/${file} is complete`, () => {
    const rules = readJson(file);
    for (const field of Object.keys(rules)) {
      assert.ok(FILE_FIELDS.includes(field), `unknown field "${field}"`);
    }
    assert.ok(isText(rules.name), 'needs a "name"');

    assert.ok(rules.countries?.length > 0, 'needs at least one country code');
    for (const code of rules.countries) {
      assert.match(code, /^[A-Z]{2}$/, `"${code}" should be a two letter code in capitals`);
      assert.notEqual(countryName(code), code, `"${code}" is not a known country code`);
    }

    // A day of slack, because contributors live in every time zone.
    const tomorrow = Date.now() + 86_400_000;
    assert.ok(parseDate(rules.reviewed, 'reviewed') <= tomorrow, '"reviewed" is in the future');

    for (const topic of TOPICS) {
      assert.ok(rules[topic], `needs a "${topic}" section`);
      checkRule(rules[topic], topic);
    }
    if (rules.changedMind.right) {
      assert.ok(rules.changedMind.days, 'changedMind needs "days" when there is a right');
    }
    if (rules.late.days) {
      assert.match(rules.late.action ?? '', /^(deliver|ship)$/, 'late needs "action": "deliver" or "ship"');
    }
  });
}

test('no country appears in two files', () => {
  const seen = new Map();
  for (const file of files) {
    for (const code of readJson(file).countries) {
      assert.ok(!seen.has(code), `${code} is in both ${seen.get(code)} and ${file}`);
      seen.set(code, file);
    }
  }
});

test('data/index.json lists every country', () => {
  const current = readJson('index.json');
  const expected = buildIndex();
  for (const [code, file] of Object.entries(expected)) {
    assert.equal(current[code], file, `add this line to data/index.json, or run "npm run index":  "${code}": "${file}"`);
  }
  for (const code of Object.keys(current)) {
    assert.ok(expected[code], `data/index.json lists ${code}, but no file covers it`);
  }
});
