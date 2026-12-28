// Turns a result into plain words. Used by the command line tool and the web page.

import { parseDate } from './core.js';

const LONG_DATE = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function longDate(isoDate) {
  return LONG_DATE.format(parseDate(isoDate));
}

export const TOPICS = {
  changedMind: 'Changed their mind',
  faulty: 'Faulty or not as described',
  late: 'Order has not arrived',
};

function countdown(daysLeft) {
  if (daysLeft === 0) return 'last day is today';
  return daysLeft === 1 ? '1 day left' : `${daysLeft} days left`;
}

const HEADLINES = {
  changedMind(rule) {
    switch (rule.status) {
      case 'open':
        return `Can return it until ${longDate(rule.lastDay)} (${countdown(rule.daysLeft)})`;
      case 'closed':
        return `Too late by law, the last day was ${longDate(rule.lastDay)}`;
      case 'needs-date':
        return `Can return it for ${rule.days} days after delivery`;
      default:
        return 'No legal right to return it';
    }
  },

  faulty(rule) {
    if (rule.fullRefundOpen) return `Full refund until ${longDate(rule.fullRefundUntil)}`;
    switch (rule.status) {
      case 'open':
        return `Covered until ${rule.minimum ? 'at least ' : ''}${longDate(rule.lastDay)}`;
      case 'closed':
        return `The ${rule.minimum ? 'minimum ' : ''}legal period ended on ${longDate(rule.lastDay)}`;
      case 'needs-date':
        return `Covered for ${rule.minimum ? 'at least ' : 'up to '}${rule.years} years after delivery`;
      case 'no-fixed-end':
        return `Covered. ${rule.limit}`;
      default:
        return 'No legal right to a remedy';
    }
  },

  late(rule) {
    const verb = rule.action === 'ship' ? 'ship' : 'arrive';
    switch (rule.status) {
      case 'waiting':
        return `Must ${verb} by ${longDate(rule.lastDay)}`;
      case 'overdue':
        return `Overdue, it had to ${verb} by ${longDate(rule.lastDay)}`;
      case 'needs-date':
        return `Must ${verb} within ${rule.days} days of the order`;
      case 'no-fixed-end':
        return rule.limit;
      default:
        return 'No legal deadline';
    }
  },
};

/** One line that answers the question for a topic: changedMind, faulty or late. */
export function headline(topic, rule) {
  return HEADLINES[topic](rule);
}

/** The topics that matter for this order, most useful first. */
export function topicsFor(result) {
  if (result.delivered) return ['changedMind', 'faulty'];
  return result.ordered ? ['late', 'changedMind', 'faulty'] : ['changedMind', 'faulty', 'late'];
}

/** Every source behind an answer, without repeats. */
export function sourcesOf(result) {
  const seen = new Map();
  for (const topic of topicsFor(result)) {
    for (const source of result[topic].sources) seen.set(source.url, source);
  }
  return [...seen.values()];
}

/** The whole answer as plain text. */
export function toText(result) {
  const lines = [
    result.rules === result.countryName
      ? result.countryName
      : `${result.countryName} (${result.rules} rules)`,
  ];
  if (result.delivered) lines.push(`Delivered on ${longDate(result.delivered)}`);
  if (result.ordered) lines.push(`Ordered on ${longDate(result.ordered)}`);

  for (const topic of topicsFor(result)) {
    const rule = result[topic];
    lines.push('', `${TOPICS[topic]}: ${headline(topic, rule)}`, `  ${rule.summary}`);
    for (const note of rule.notes) lines.push(`  - ${note}`);
    if (rule.notCovered) lines.push(`  - Does not apply to: ${rule.notCovered.join('; ')}.`);
  }

  lines.push('', `Sources, checked on ${longDate(result.reviewed)}:`);
  for (const source of sourcesOf(result)) lines.push(`  ${source.title}: ${source.url}`);
  lines.push('', 'General information, not legal advice. Shops can always offer more than this.');
  return lines.join('\n');
}
