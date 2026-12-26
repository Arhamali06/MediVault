import { dateKeyFromToday, fromDateKey, toDateKey, todayKey } from './dates';

/** Date ranges and counts for the charts of the Admin Dashboard. All dates are date keys. */

export interface DateRange {
  from: string;
  to: string;
}

export interface Bucket extends DateRange {
  label: string;
}

export const dayOf = (iso: string): string => toDateKey(new Date(iso));
export const inRange = (key: string, { from, to }: DateRange): boolean =>
  (!from || key >= from) && (!to || key <= to);

/** The current month and the months before it. */
export function lastMonths(count: number): DateRange {
  const now = new Date();
  return {
    from: toDateKey(new Date(now.getFullYear(), now.getMonth() - count + 1, 1)),
    to: todayKey(),
  };
}

export type Unit = 'day' | 'week' | 'month' | 'year';

const daysBetween = ({ from, to }: DateRange): number =>
  Math.round((fromDateKey(to).getTime() - fromDateKey(from).getTime()) / 864e5) + 1;

/** The unit that gives a readable number of points. */
export function unitFor(range: DateRange): Unit {
  const days = daysBetween(range);
  return days <= 31 ? 'day' : days <= 92 ? 'week' : 'month';
}

/** Splits a range into days, weeks, months or years, each cut off at the ends of the range. */
export function bucketsOf(range: DateRange, unit: Unit): Bucket[] {
  if (!range.from || !range.to || range.from > range.to) return [];
  const buckets: Bucket[] = [];
  const manyYears = range.from.slice(0, 4) !== range.to.slice(0, 4);
  let start = fromDateKey(range.from);
  while (toDateKey(start) <= range.to && buckets.length < 400) {
    const year = start.getFullYear();
    const month = start.getMonth();
    const day = start.getDate();
    const next =
      unit === 'year'
        ? new Date(year + 1, 0, 1)
        : unit === 'month'
          ? new Date(year, month + 1, 1)
          : new Date(year, month, day + (unit === 'week' ? 7 : 1));
    const last = toDateKey(new Date(next.getFullYear(), next.getMonth(), next.getDate() - 1));
    const label =
      unit === 'year'
        ? String(year)
        : unit === 'month'
          ? start.toLocaleDateString('en-US', {
              month: 'short',
              ...(manyYears && { year: '2-digit' }),
            })
          : start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    buckets.push({ label, from: toDateKey(start), to: last < range.to ? last : range.to });
    start = next;
  }
  return buckets;
}

/** How many of the days fall in each bucket. */
export const countIn = (days: string[], buckets: Bucket[]): number[] =>
  buckets.map((bucket) => days.filter((day) => inRange(day, bucket)).length);

/** How many there were in total at the end of each bucket. */
export const totalAt = (days: string[], buckets: Bucket[]): number[] =>
  buckets.map((bucket) => days.filter((day) => day <= bucket.to).length);

/** Growth of a total over the last days, in percent (null when it started from nothing). */
export function growth(days: string[], period: number): number | null {
  const before = days.filter((day) => day <= dateKeyFromToday(-period)).length;
  return before ? ((days.length - before) / before) * 100 : null;
}

/** Seven totals, evenly spread over the period, for a small trend line. */
export const trend = (days: string[], period: number): number[] =>
  Array.from({ length: 7 }, (_, index) => {
    const until = dateKeyFromToday(-Math.round((period * (6 - index)) / 6));
    return days.filter((day) => day <= until).length;
  });

export const percent = (part: number, whole: number): number =>
  whole ? Math.round((part / whole) * 100) : 0;
