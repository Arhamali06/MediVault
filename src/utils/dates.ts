/** Calendar-day helpers. A "date key" is a local `YYYY-MM-DD` string (never UTC). */
const pad = (value: number): string => String(value).padStart(2, '0');

export const toDateKey = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const todayKey = (): string => toDateKey(new Date());

/** Local date key `days` from today (negative values go back in time). */
export function dateKeyFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

/** "Today", "Tomorrow" or "In 4 days" for a day that is still to come. */
export function untilDay(key: string): string {
  const days = Math.round((fromDateKey(key).getTime() - fromDateKey(todayKey()).getTime()) / 864e5);
  return days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`;
}

/** Turns a date key into a local Date at midnight. */
export const fromDateKey = (key: string): Date => new Date(`${key}T00:00:00`);

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Records store display dates such as "02 Sept 2026"; this gives their date key ('' if unreadable). */
export function recordDateKey(value: string): string {
  const match = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{4})$/.exec(value.trim());
  if (match) {
    const month = MONTHS.indexOf(match[2].toLowerCase());
    if (month >= 0) return `${match[3]}-${pad(month + 1)}-${pad(Number(match[1]))}`;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : toDateKey(parsed);
}

/** Display format used by medical records. */
export const formatRecordDate = (date: Date): string =>
  date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/** Display text for a record's date key, such as "12 Nov 2026". */
export const showDay = (key: string): string => (key ? formatRecordDate(fromDateKey(key)) : '-');

/** Display text for a moment, such as "12 Nov 2026, 09:15 am". */
export const showMoment = (iso: string): string => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? '-'
    : `${formatRecordDate(date)}, ${date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true })}`;
};
