// Works out return and refund deadlines from one country's rules.
// Uses no Node or browser APIs, so it runs anywhere.

const DAY = 86_400_000;

// Codes people often type that are not the official ISO code.
const ALIASES = { UK: 'GB', EL: 'GR' };

/** Turns "uk", " GB " or "gb" into "GB". */
export function countryCode(input) {
  const code = String(input ?? '').trim().toUpperCase();
  return ALIASES[code] ?? code;
}

/** The country's name in English, or in another language if you pass one. */
export function countryName(code, language = 'en') {
  try {
    return new Intl.DisplayNames([language], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Reads "YYYY-MM-DD" and refuses anything that is not a real date. */
export function parseDate(value, label = 'date') {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ''));
  if (match) {
    const [year, month, day] = match.slice(1).map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    const isReal =
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day;
    if (isReal) return date;
  }
  throw new RangeError(`${label} must be a real date written as YYYY-MM-DD, but got "${value}"`);
}

export function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

export function addDays(date, days) {
  return new Date(date.getTime() + days * DAY);
}

export function addYears(date, years) {
  const moved = new Date(date);
  moved.setUTCFullYear(date.getUTCFullYear() + years);
  // 29 February does not exist in most years, so fall back to 28 February.
  return moved.getUTCMonth() === date.getUTCMonth() ? moved : addDays(moved, -1);
}

/** Moves a Saturday or Sunday to the Monday after it. */
export function toWeekday(date) {
  const day = date.getUTCDay();
  if (day === 6) return addDays(date, 2);
  if (day === 0) return addDays(date, 1);
  return date;
}

function todayLocal() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function lastDayOf(rule, start) {
  const last = rule.days ? addDays(start, rule.days) : addYears(start, rule.years);
  return rule.movesToWeekday ? toWeekday(last) : last;
}

function assess(rule, start, asOf, words) {
  const base = { ...rule, lastDay: null, daysLeft: null };
  if (!rule.right) return { ...base, status: 'no-right' };
  if (!rule.days && !rule.years) return { ...base, status: 'no-fixed-end' };
  if (!start) return { ...base, status: 'needs-date' };

  const last = lastDayOf(rule, start);
  const daysLeft = Math.round((last - asOf) / DAY);
  return {
    ...base,
    status: daysLeft >= 0 ? words.before : words.after,
    lastDay: formatDate(last),
    daysLeft,
  };
}

/**
 * Applies one set of rules to one order.
 *
 * rules      the contents of a file in data/
 * country    two letter country code
 * delivered  the day the parcel arrived, "YYYY-MM-DD"
 * ordered    the day the order was placed, "YYYY-MM-DD"
 * asOf       the day to check for, today if left out
 */
export function applyRules(rules, { country, delivered, ordered, asOf } = {}) {
  const code = countryCode(country);
  const day = asOf ? parseDate(asOf, 'asOf') : todayLocal();
  const deliveredOn = delivered ? parseDate(delivered, 'delivered') : null;
  const orderedOn = ordered ? parseDate(ordered, 'ordered') : null;

  if (deliveredOn && orderedOn && deliveredOn < orderedOn) {
    throw new RangeError('delivered cannot be earlier than ordered');
  }

  const window = { before: 'open', after: 'closed' };
  const faulty = assess(rules.faulty, deliveredOn, day, window);

  // Some countries promise a full refund for a short time first, then a repair.
  if (rules.faulty.fullRefundDays && deliveredOn) {
    const until = addDays(deliveredOn, rules.faulty.fullRefundDays);
    faulty.fullRefundUntil = formatDate(until);
    faulty.fullRefundOpen = until >= day;
  }

  return {
    country: code,
    countryName: countryName(code),
    rules: rules.name,
    reviewed: rules.reviewed,
    asOf: formatDate(day),
    delivered: deliveredOn ? formatDate(deliveredOn) : null,
    ordered: orderedOn ? formatDate(orderedOn) : null,
    changedMind: assess(rules.changedMind, deliveredOn, day, window),
    faulty,
    late: assess(rules.late, orderedOn, day, { before: 'waiting', after: 'overdue' }),
  };
}
