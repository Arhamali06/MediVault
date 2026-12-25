import { useState, type FormEvent } from 'react';
import { CardHead, Switch } from '../../../components/doctor/ui/Bits';
import { Icon } from '../../../components/patient/icons/Icon';
import { Modal } from '../../../components/patient/ui/Modal';
import { useDoctor } from '../../../context/DoctorStore';
import type { Availability, DaySchedule, TimeRange } from '../../../types/doctor';
import { todayKey } from '../../../utils/dates';
import { VISIT_MINUTES, formatRange } from '../../../utils/schedule';

const MESSAGE_LIMIT = 200;

interface AvailabilityPanelProps {
  draft: Availability;
  onChange: (draft: Availability) => void;
}

/** Edits a draft; nothing applies to bookings until "Save Schedule Changes". */
export function AvailabilityPanel({ draft, onChange }: AvailabilityPanelProps) {
  const { availability, saveAvailability, openModal, notify } = useDoctor();
  const [editing, setEditing] = useState<{ day: number; slot?: number } | null>(null);
  const [error, setError] = useState('');
  const today = todayKey();
  const { vacation } = draft;
  const dirty = JSON.stringify(draft) !== JSON.stringify(availability);

  const change = (changes: Partial<Availability>) => {
    setError('');
    onChange({ ...draft, ...changes });
  };
  const changeDay = (index: number, changes: Partial<DaySchedule>) =>
    change({
      week: draft.week.map((day, i) => (i === index ? { ...day, ...changes } : day)),
    });

  const source = draft.week.find((day) => day.enabled && day.slots.length);
  const applyToAll = () => {
    if (!source) {
      notify('Add a time slot to a day first.');
      return;
    }
    openModal({
      kind: 'confirm',
      title: 'Apply to all working days?',
      message: `The time slots of ${source.day} will replace the slots of every day that is switched on. Off days stay off.`,
      confirmLabel: 'Apply',
      onConfirm: () => {
        change({
          week: draft.week.map((day) => (day.enabled ? { ...day, slots: source.slots } : day)),
        });
        notify(`${source.day}'s time slots were copied. Save to apply them.`);
      },
    });
  };

  const save = () => {
    const empty = draft.week.find((day) => day.enabled && !day.slots.length);
    if (empty) {
      setError(`Add a time slot for ${empty.day}, or switch the day off.`);
      return;
    }
    if (vacation.enabled) {
      if (!vacation.from || !vacation.to) {
        setError('Choose both dates for vacation mode.');
        return;
      }
      if (vacation.to < vacation.from) {
        setError('The vacation cannot end before it starts.');
        return;
      }
      if (vacation.to < today) {
        setError('The vacation dates are in the past.');
        return;
      }
    }
    saveAvailability({ ...draft, message: draft.message.trim() });
    notify('Schedule changes saved.');
  };

  return (
    <section className="d-side-grid">
      <div className="col">
        <div className="card d-pad">
          <CardHead
            icon="cal"
            title="Weekly Schedule"
            text="Set your working days and available time slots."
          >
            <button type="button" className="va" onClick={applyToAll}>
              <Icon name="cal" /> Apply to All Days
            </button>
          </CardHead>
          <div className="d-week">
            <div className="d-week-head" aria-hidden="true">
              <span>Day</span>
              <span>Availability</span>
              <span>Time Slots</span>
              <span>Action</span>
            </div>
            {draft.week.map((day, index) => (
              <div className={day.enabled ? 'd-week-row' : 'd-week-row off'} key={day.day}>
                <b>{day.day}</b>
                <span className="d-week-on">
                  <Switch
                    label={`${day.day} available`}
                    checked={day.enabled}
                    onChange={(enabled) => changeDay(index, { enabled })}
                  />
                  {day.enabled ? 'Available' : 'Off Day'}
                </span>
                <span className="d-week-slots">
                  {day.enabled
                    ? day.slots.map((slot, slotIndex) => (
                        <button
                          key={slot.from}
                          type="button"
                          aria-label={`Edit ${day.day} ${formatRange(slot)}`}
                          onClick={() => setEditing({ day: index, slot: slotIndex })}
                        >
                          {formatRange(slot)}
                        </button>
                      ))
                    : '—'}
                  {day.enabled && !day.slots.length && <small>No time slots yet</small>}
                </span>
                <span className="d-week-actions">
                  <button
                    type="button"
                    className="d-plain"
                    disabled={!day.enabled}
                    onClick={() => setEditing({ day: index })}
                  >
                    <Icon name="plus" /> Add Slot
                  </button>
                  <button
                    type="button"
                    className="d-more"
                    aria-label={`Remove all ${day.day} slots`}
                    disabled={!day.enabled || !day.slots.length}
                    onClick={() => changeDay(index, { slots: [] })}
                  >
                    <Icon name="trash" />
                  </button>
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="card d-pad d-quick-tips">
          <Icon name="bulb" />
          <div>
            <h3>Quick Tips</h3>
            <p>Keep your schedule up to date to provide better care and avoid double bookings.</p>
          </div>
        </div>
      </div>

      <div className="col">
        <div className="card d-pad d-mint d-emergency">
          <CardHead
            icon="warn"
            title="Emergency / Unavailable Mode"
            text="Temporarily stop new appointments for today."
          />
          <div className="d-line">
            <div>
              <b>Mark Today as Unavailable</b>
              <small>No bookings will be allowed for today.</small>
            </div>
            <Switch
              label="Mark today as unavailable"
              checked={draft.unavailableOn === today}
              onChange={(on) => change({ unavailableOn: on ? today : '' })}
            />
          </div>
          <label className="d-message">
            <span>
              <b>Add a Message for Patients</b> (Optional)
            </span>
            <textarea
              rows={3}
              maxLength={MESSAGE_LIMIT}
              value={draft.message}
              onChange={(event) => change({ message: event.target.value })}
            />
            <small>
              {draft.message.length}/{MESSAGE_LIMIT}
            </small>
          </label>
        </div>
        <div className="card d-pad d-mint">
          <CardHead
            icon="case"
            title="Vacation Mode"
            text="Set a date range when you will be on leave."
          />
          <div className="d-two">
            <label className="d-date">
              From Date
              <input
                type="date"
                min={today}
                value={vacation.from}
                onChange={(event) =>
                  change({ vacation: { ...vacation, from: event.target.value } })
                }
              />
            </label>
            <label className="d-date">
              To Date
              <input
                type="date"
                min={vacation.from || today}
                value={vacation.to}
                onChange={(event) => change({ vacation: { ...vacation, to: event.target.value } })}
              />
            </label>
          </div>
          <div className="d-line">
            <b>Enable Vacation Mode</b>
            <Switch
              label="Enable vacation mode"
              checked={vacation.enabled}
              onChange={(enabled) => change({ vacation: { ...vacation, enabled } })}
            />
          </div>
          <p className="d-note">
            <Icon name="info" /> During this period, no new appointments will be bookable.
          </p>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="cf" disabled={!dirty} onClick={save}>
          <Icon name="save" /> Save Schedule Changes
        </button>
        {dirty && <p className="d-unsaved">You have unsaved changes.</p>}
      </div>

      {editing && (
        <SlotModal
          day={draft.week[editing.day]}
          index={editing.slot}
          onClose={() => setEditing(null)}
          onSave={(slots) => {
            changeDay(editing.day, { slots });
            setEditing(null);
          }}
        />
      )}
    </section>
  );
}

const toInput = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const fromInput = (value: string) => {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
};

interface SlotModalProps {
  day: DaySchedule;
  /** Slot being edited; undefined adds a new one. */
  index?: number;
  onClose: () => void;
  onSave: (slots: TimeRange[]) => void;
}

function SlotModal({ day, index, onClose, onSave }: SlotModalProps) {
  const current = index === undefined ? undefined : day.slots[index];
  const [from, setFrom] = useState(current ? toInput(current.from) : '');
  const [to, setTo] = useState(current ? toInput(current.to) : '');
  const [error, setError] = useState('');
  const others = day.slots.filter((_, i) => i !== index);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!from || !to) {
      setError('Enter a start and an end time.');
      return;
    }
    const slot = { from: fromInput(from), to: fromInput(to) };
    if (slot.to - slot.from < VISIT_MINUTES) {
      setError(`The end must be at least ${VISIT_MINUTES} minutes after the start.`);
      return;
    }
    const clash = others.find((other) => slot.from < other.to && other.from < slot.to);
    if (clash) {
      setError(`This overlaps with ${formatRange(clash)}.`);
      return;
    }
    onSave([...others, slot].sort((a, b) => a.from - b.from));
  };

  return (
    <Modal title={`${current ? 'Edit' : 'Add'} ${day.day} slot`} onClose={onClose}>
      <form onSubmit={submit} onChange={() => setError('')} noValidate>
        <div className="d-two">
          <label className="m-field">
            From
            <input
              type="time"
              step={VISIT_MINUTES * 60}
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          </label>
          <label className="m-field">
            To
            <input
              type="time"
              step={VISIT_MINUTES * 60}
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </label>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="m-actions">
          {current && (
            <button type="button" className="m-btn danger" onClick={() => onSave(others)}>
              Remove slot
            </button>
          )}
          <button type="button" className="m-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="m-btn primary">
            {current ? 'Update slot' : 'Add slot'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
