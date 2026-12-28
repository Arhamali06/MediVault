import type { CSSProperties } from 'react';
import { dateKeyFromToday, fromDateKey } from '../../../utils/dates';

interface WeekStripProps {
  label: string;
  /** How many appointments are on this day. */
  countOn: (day: string) => number;
  /** Selected day as a date key. */
  value: string;
  onChange: (day: string, offset: number) => void;
}

const DAYS = [0, 1, 2, 3, 4, 5, 6];

/** Today and the next six days as buttons, each with its number of appointments. */
export function WeekStrip({ label, countOn, value, onChange }: WeekStripProps) {
  const days = DAYS.map((offset) => {
    const key = dateKeyFromToday(offset);
    return { offset, key, date: fromDateKey(key), count: countOn(key) };
  });
  const most = Math.max(1, ...days.map(({ count }) => count));
  return (
    <div className="week" role="group" aria-label={label}>
      {days.map(({ offset, key, date, count }) => (
        <button
          key={key}
          type="button"
          className={count ? 'week-day' : 'week-day free'}
          aria-pressed={key === value}
          onClick={() => onChange(key, offset)}
        >
          <small>{offset ? date.toLocaleDateString('en-US', { weekday: 'short' }) : 'Today'}</small>
          <b>{date.getDate()}</b>
          <span>{count ? `${count} visit${count === 1 ? '' : 's'}` : 'Free'}</span>
          <i style={{ '--part': count / most } as CSSProperties} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
