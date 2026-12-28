import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, countries, rulesFor } from '../src/index.js';

test('counts 14 days from the day after delivery', () => {
  const { changedMind } = check({ country: 'DE', delivered: '2026-12-10', asOf: '2026-12-20' });
  assert.equal(changedMind.lastDay, '2026-12-24');
  assert.equal(changedMind.daysLeft, 4);
  assert.equal(changedMind.status, 'open');
});

test('the last day itself still counts', () => {
  const order = { country: 'DE', delivered: '2026-12-10' };
  assert.equal(check({ ...order, asOf: '2026-12-24' }).changedMind.status, 'open');
  assert.equal(check({ ...order, asOf: '2026-12-25' }).changedMind.status, 'closed');
});

test('in the EU a last day on a weekend moves to Monday', () => {
  // 26 December 2026 is a Saturday and 27 December a Sunday.
  assert.equal(check({ country: 'FR', delivered: '2026-12-12' }).changedMind.lastDay, '2026-12-28');
  assert.equal(check({ country: 'FR', delivered: '2026-12-13' }).changedMind.lastDay, '2026-12-28');
});

test('in the UK a last day on a weekend stays where it is', () => {
  assert.equal(check({ country: 'GB', delivered: '2026-12-12' }).changedMind.lastDay, '2026-12-26');
});

test('EU goods are covered for 2 years, including from a leap day', () => {
  assert.equal(check({ country: 'IT', delivered: '2026-12-10' }).faulty.lastDay, '2028-12-10');
  assert.equal(check({ country: 'IT', delivered: '2028-02-29' }).faulty.lastDay, '2030-02-28');
});

test('UK goods have a 30 day full refund period, then a longer claim period', () => {
  const order = { country: 'GB', delivered: '2026-12-01' };
  const lastRefundDay = check({ ...order, asOf: '2026-12-31' }).faulty;
  assert.equal(lastRefundDay.fullRefundUntil, '2026-12-31');
  assert.equal(lastRefundDay.fullRefundOpen, true);

  const dayAfter = check({ ...order, asOf: '2027-01-01' }).faulty;
  assert.equal(dayAfter.fullRefundOpen, false);
  assert.equal(dayAfter.status, 'open');
  assert.equal(dayAfter.lastDay, '2032-12-01');
});

test('Australia, New Zealand and the US have no change of mind right', () => {
  for (const country of ['AU', 'NZ', 'US']) {
    const result = check({ country, delivered: '2026-12-10' });
    assert.equal(result.changedMind.status, 'no-right', country);
    assert.equal(result.changedMind.lastDay, null, country);
    assert.equal(result.faulty.status, 'no-fixed-end', country);
  }
});

test('works out when a late order becomes overdue', () => {
  const order = { country: 'US', ordered: '2026-12-01' };
  assert.equal(check({ ...order, asOf: '2026-12-31' }).late.status, 'waiting');
  const overdue = check({ ...order, asOf: '2027-01-01' }).late;
  assert.equal(overdue.status, 'overdue');
  assert.equal(overdue.lastDay, '2026-12-31');
  assert.equal(overdue.daysLeft, -1);
});

test('asks for a date when it needs one', () => {
  const result = check({ country: 'ES' });
  assert.equal(result.changedMind.status, 'needs-date');
  assert.equal(result.late.status, 'needs-date');
});

test('uses today when no day is given', () => {
  const now = new Date();
  const pad = (number) => String(number).padStart(2, '0');
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  assert.equal(check({ country: 'ES' }).asOf, today);
});

test('accepts lower case codes and the common UK and EL codes', () => {
  assert.equal(check({ country: 'de' }).countryName, 'Germany');
  assert.equal(check({ country: 'UK' }).country, 'GB');
  assert.equal(check({ country: 'el' }).country, 'GR');
});

test('explains what is wrong with bad input', () => {
  assert.throws(() => rulesFor('ZZ'), /No rules for "ZZ" yet.*CONTRIBUTING/);
  assert.throws(() => check(), /No rules for/);
  assert.throws(() => check({ country: 'DE', delivered: '2026-02-30' }), /delivered must be a real date/);
  assert.throws(() => check({ country: 'DE', delivered: '10/12/2026' }), /YYYY-MM-DD/);
  assert.throws(
    () => check({ country: 'DE', ordered: '2026-12-10', delivered: '2026-12-01' }),
    /earlier than ordered/,
  );
});

test('lists countries by name', () => {
  const list = countries();
  assert.equal(list[0].name, 'Australia');
  assert.ok(list.some(({ code, name }) => code === 'GB' && name === 'United Kingdom'));
});
