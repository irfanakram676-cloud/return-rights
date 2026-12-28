export interface Source {
  title: string;
  url: string;
}

export interface Rule {
  /** False when the law gives no right at all. */
  right: boolean;
  /** Length of the period in days, when the law fixes one. */
  days?: number;
  /** Length of the period in years, when the law fixes one. */
  years?: number;
  /** True when the period is a minimum and national law can give more. */
  minimum?: boolean;
  /** True when a last day on a weekend moves to the next Monday. */
  movesToWeekday?: boolean;
  /** Days in which a faulty item can be rejected for a full refund. */
  fullRefundDays?: number;
  /** For late orders: whether the shop must have delivered or only shipped. */
  action?: 'deliver' | 'ship';
  /** Says how long the right lasts when there is no fixed number of days or years. */
  limit?: string;
  summary: string;
  notes: string[];
  notCovered?: string[];
  sources: Source[];
}

export interface CountryRules {
  name: string;
  countries: string[];
  reviewed: string;
  changedMind: Rule;
  faulty: Rule;
  late: Rule;
}

export interface Assessment extends Rule {
  status:
    | 'open'
    | 'closed'
    | 'waiting'
    | 'overdue'
    | 'no-right'
    | 'no-fixed-end'
    | 'needs-date';
  /** Last day as YYYY-MM-DD, or null when there is nothing to work out. */
  lastDay: string | null;
  /** Negative once the last day has passed. */
  daysLeft: number | null;
  fullRefundUntil?: string;
  fullRefundOpen?: boolean;
}

export interface Order {
  /** Two letter country code, such as "DE". "UK" also works. */
  country: string;
  /** The day the parcel arrived, YYYY-MM-DD. */
  delivered?: string;
  /** The day the order was placed, YYYY-MM-DD. */
  ordered?: string;
  /** The day to check for, YYYY-MM-DD. Today if left out. */
  asOf?: string;
}

export interface Result {
  country: string;
  countryName: string;
  rules: string;
  reviewed: string;
  asOf: string;
  delivered: string | null;
  ordered: string | null;
  changedMind: Assessment;
  faulty: Assessment;
  late: Assessment;
}

/** What the law gives a customer in this country, with the last day worked out. */
export function check(order: Order): Result;

/** The raw rules for a country, as written in data/. */
export function rulesFor(country: string): CountryRules;

/** Every covered country, sorted by name. */
export function countries(): { code: string; name: string }[];

/** The whole answer as plain text. */
export function toText(result: Result): string;
