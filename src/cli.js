#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { check, countries, toText } from './index.js';

const HELP = `Look up a customer's legal return and refund rights.

Usage
  return-rights <country> [options]

Options
  --delivered <date>  the day the parcel arrived
  --ordered <date>    the day the order was placed
  --today <date>      check for another day instead of today
  --json              print the result as JSON
  --list              list every country covered
  --help              show this text

Dates are written as YYYY-MM-DD. Countries are two letter codes, such as DE, GB or AU.

Example
  return-rights DE --delivered 2026-12-10`;

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      delivered: { type: 'string' },
      ordered: { type: 'string' },
      today: { type: 'string' },
      json: { type: 'boolean' },
      list: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (values.list) {
    for (const { code, name } of countries()) console.log(`${code}  ${name}`);
    return;
  }
  if (values.help) return console.log(HELP);
  if (positionals.length !== 1) return fail(HELP);

  const result = check({
    country: positionals[0],
    delivered: values.delivered,
    ordered: values.ordered,
    asOf: values.today,
  });
  console.log(values.json ? JSON.stringify(result, null, 2) : toText(result));
}

try {
  main();
} catch (error) {
  fail(error.message);
}
