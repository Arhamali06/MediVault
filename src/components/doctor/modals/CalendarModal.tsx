import { useState } from 'react';
import { useDoctor } from '../../../context/DoctorStore';
import { monthLabel } from '../../../data/clinicSeed';
import { fromDateKey, toDateKey, todayKey } from '../../../utils/dates';
import { byTime, closedReason, formatDay, statusOf } from '../../../utils/schedule';
import { Icon } from '../../patient/icons/Icon';
import { Modal } from '../../patient/ui/Modal';
import { VisitStatusTag } from '../ui/Bits';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Month view of the confirmed and completed appointments. */
export function CalendarModal() {
  const { visits, availability, patientById, openModal, closeModal } = useDoctor();
  const [selected, setSelected] = useState(todayKey);
  const [month, setMonth] = useState(() => `${todayKey().slice(0, 8)}01`);

  const first = fromDateKey(month);
  const lead = (first.getDay() + 6) % 7;
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: count }, (_, index) =>
    toDateKey(new Date(first.getFullYear(), first.getMonth(), index + 1)),
  );
  const shown = visits.filter((visit) =>
    ['Confirmed', 'Completed', 'Requested'].includes(statusOf(visit)),
  );
  const move = (step: number) =>
    setMonth(toDateKey(new Date(first.getFullYear(), first.getMonth() + step, 1)));
  const ofDay = shown.filter((visit) => visit.date === selected).sort(byTime);
  const closed = selected >= todayKey() ? closedReason(availability, selected) : '';

  return (
    <Modal title="Schedule calendar" onClose={closeModal}>
      <div className="d-cal-head">
        <button type="button" aria-label="Previous month" onClick={() => move(-1)}>
          <Icon name="left" />
        </button>
        <b aria-live="polite">{monthLabel(month)}</b>
        <button type="button" aria-label="Next month" onClick={() => move(1)}>
          <Icon name="chv" />
        </button>
      </div>
      <div className="d-cal">
        {WEEKDAYS.map((day) => (
          <small key={day}>{day}</small>
        ))}
        {days.map((key, index) => {
          const total = shown.filter((visit) => visit.date === key).length;
          return (
            <button
              key={key}
              type="button"
              style={index === 0 ? { gridColumnStart: lead + 1 } : undefined}
              className={[key === selected && 'on', key === todayKey() && 'today']
                .filter(Boolean)
                .join(' ')}
              aria-pressed={key === selected}
              aria-label={`${formatDay(key)}, ${total} appointments`}
              onClick={() => setSelected(key)}
            >
              {index + 1}
              {total > 0 && <i>{total}</i>}
            </button>
          );
        })}
      </div>
      <h3 className="d-cal-day">{formatDay(selected)}</h3>
      {closed && <p className="booking-hint">{closed}</p>}
      <ul className="d-cal-list">
        {ofDay.map((visit) => (
          <li key={visit.id}>
            <button type="button" onClick={() => openModal({ kind: 'visit', id: visit.id })}>
              <b>{visit.time}</b>
              <span>{patientById(visit.patientId)?.name}</span>
              <VisitStatusTag visit={visit} />
            </button>
          </li>
        ))}
      </ul>
      {!ofDay.length && <p className="booking-hint">No appointments on this day.</p>}
      <div className="m-actions">
        <button
          type="button"
          className="m-btn primary"
          disabled={selected < todayKey() || Boolean(closed)}
          onClick={() => openModal({ kind: 'book', date: selected })}
        >
          Book on this day
        </button>
      </div>
    </Modal>
  );
}
