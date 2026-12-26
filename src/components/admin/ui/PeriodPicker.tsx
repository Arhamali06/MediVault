import { useMemo, useState } from 'react';
import { lastMonths, type DateRange } from '../../../utils/analytics';
import { todayKey } from '../../../utils/dates';
import { DateField } from './Bits';

type Period = '6' | '12' | 'custom';
const PERIODS: { value: Period; label: string }[] = [
  { value: '6', label: 'Last 6 Months' },
  { value: '12', label: 'Last Year' },
  { value: 'custom', label: 'Custom' },
];

/** The chosen period and the dates it stands for. */
export function usePeriod() {
  const [period, setPeriod] = useState<Period>('6');
  const [custom, setCustom] = useState<DateRange>(() => lastMonths(3));
  const range = useMemo(
    () => (period === 'custom' ? custom : lastMonths(Number(period))),
    [period, custom],
  );
  return { period, setPeriod, custom, setCustom, range };
}

export function PeriodPicker({ value }: { value: ReturnType<typeof usePeriod> }) {
  const { period, setPeriod, custom, setCustom } = value;
  return (
    <div className="a-period">
      <div role="group" aria-label="Period">
        {PERIODS.map((item) => (
          <button
            key={item.value}
            type="button"
            className={item.value === period ? 'on' : undefined}
            aria-pressed={item.value === period}
            onClick={() => setPeriod(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {period === 'custom' && (
        <div className="a-dates">
          <DateField
            label="From"
            value={custom.from}
            max={custom.to || todayKey()}
            onChange={(from) => setCustom({ ...custom, from })}
          />
          <DateField
            label="To"
            value={custom.to}
            min={custom.from}
            max={todayKey()}
            onChange={(to) => setCustom({ ...custom, to })}
          />
        </div>
      )}
    </div>
  );
}
