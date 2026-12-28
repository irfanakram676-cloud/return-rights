import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { check, countries, toText } from '../src/index.js';
import { headline } from '../src/text.js';

const cli = fileURLToPath(new URL('../src/cli.js', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });

test('the headline answers the question', () => {
  const at = (asOf) => check({ country: 'DE', delivered: '2026-12-10', asOf }).changedMind;
  assert.equal(headline('changedMind', at('2026-12-20')), 'Can return it until 24 December 2026 (4 days left)');
  assert.equal(headline('changedMind', at('2026-12-23')), 'Can return it until 24 December 2026 (1 day left)');
  assert.equal(headline('changedMind', at('2026-12-24')), 'Can return it until 24 December 2026 (last day is today)');
  assert.equal(headline('changedMind', at('2026-12-28')), 'Too late by law, the last day was 24 December 2026');
});

test('every country reads well in every state', () => {
  const states = [
    {},
    { ordered: '2026-12-01', asOf: '2026-12-05' },
    { ordered: '2026-12-01', delivered: '2026-12-10', asOf: '2026-12-12' },
    { ordered: '2016-12-01', delivered: '2016-12-10', asOf: '2026-12-28' },
  ];
  for (const { code } of countries()) {
    for (const state of states) {
      const text = toText(check({ country: code, ...state }));
      assert.doesNotMatch(text, /undefined|null|NaN|Invalid/, `${code} ${JSON.stringify(state)}`);
      assert.match(text, /not legal advice/);
    }
  }
});

test('a late order leads with the delivery deadline, a delivered one leaves it out', () => {
  const waiting = toText(check({ country: 'US', ordered: '2026-11-01', asOf: '2026-12-28' }));
  assert.match(waiting, /^United States\nOrdered on 1 November 2026\n\nOrder has not arrived: Overdue/);
  const delivered = toText(check({ country: 'US', delivered: '2026-12-10', asOf: '2026-12-28' }));
  assert.doesNotMatch(delivered, /Order has not arrived/);
});

test('the command line tool prints an answer', () => {
  const { status, stdout } = run('uk', '--delivered', '2026-12-10', '--today', '2026-12-28');
  assert.equal(status, 0);
  assert.match(stdout, /^United Kingdom\nDelivered on 10 December 2026/);
  assert.match(stdout, /Too late by law, the last day was 24 December 2026/);
  assert.match(stdout, /Full refund until 9 January 2027/);
});

test('the command line tool can print JSON and list countries', () => {
  const { stdout } = run('AU', '--json');
  assert.equal(JSON.parse(stdout).changedMind.status, 'no-right');
  assert.match(run('--list').stdout, /^DE {2}Germany$/m);
});

test('the command line tool fails with a clear message', () => {
  for (const args of [['ZZ'], ['DE', '--delivered', 'yesterday'], ['--nonsense'], []]) {
    const { status, stderr } = run(...args);
    assert.equal(status, 1, args.join(' '));
    assert.ok(stderr.trim().length > 0, args.join(' '));
    assert.doesNotMatch(stderr, /at .*\.js:\d+/, 'no stack trace');
  }
});
