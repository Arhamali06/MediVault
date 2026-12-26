import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDoctor } from '../../../context/DoctorStore';
import { useVisitActions } from '../../../hooks/useVisitActions';
import { DOCTOR_ROUTES } from '../../../routes/paths';
import type { VisitType } from '../../../types/doctor';
import { requestStatusOf } from '../../../utils/careStatus';
import { todayKey } from '../../../utils/dates';
import {
  ageOf,
  closedReason,
  firstOpenDay,
  formatDay,
  slotsOn,
  statusOf,
  visitRange,
} from '../../../utils/schedule';
import { Icon } from '../../patient/icons/Icon';
import { Dropdown } from '../../patient/ui/Dropdown';
import { Modal } from '../../patient/ui/Modal';
import { PatientAvatar } from '../ui/Avatars';
import { VisitStatusTag } from '../ui/Bits';

const VISIT_TYPES: VisitType[] = [
  'Consultation',
  'Follow-up',
  'Routine Checkup',
  'Lab Results Review',
];

export function VisitModal({ id }: { id: string }) {
  const { visits, requests, patientById, openModal, closeModal } = useDoctor();
  const { approve, reject, cancel } = useVisitActions();
  const navigate = useNavigate();
  const visit = visits.find((item) => item.id === id);
  const patient = visit && patientById(visit.patientId);
  if (!visit || !patient) return null;
  const status = statusOf(visit);
  const asked = requests.some(
    (item) => item.patientId === patient.id && requestStatusOf(item, visits) === 'Pending',
  );

  return (
    <Modal title="Appointment details" onClose={closeModal}>
      <div className="d-person">
        <PatientAvatar patient={patient} size={64} />
        <div>
          <b>{patient.name}</b>
          <small>
            {patient.pid} • {ageOf(patient.dateOfBirth)} years • {patient.gender}
          </small>
        </div>
        <VisitStatusTag visit={visit} />
      </div>
      <dl className="d-facts">
        <dt>Date</dt>
        <dd>{formatDay(visit.date)}</dd>
        <dt>Time</dt>
        <dd>{visitRange(visit)}</dd>
        <dt>Visit type</dt>
        <dd>{visit.type}</dd>
        <dt>Reason</dt>
        <dd>{visit.reason || 'Not provided'}</dd>
        {patient.since && (
          <>
            <dt>Phone</dt>
            <dd>{patient.phone || '-'}</dd>
            <dt>Conditions</dt>
            <dd>{patient.conditions.join(', ') || 'None recorded'}</dd>
          </>
        )}
      </dl>
      {!patient.since && (
        <p className="d-note">
          <Icon name="info" />
          Not one of your patients yet. Accepting a request adds them to My Patients.
        </p>
      )}
      {asked && (
        <p className="d-note">
          <Icon name="info" />
          You asked this patient for records and are waiting for an answer.
        </p>
      )}
      <div className="m-actions d-wrap">
        {status === 'Confirmed' && !asked && (
          <button
            type="button"
            className="m-btn"
            onClick={() =>
              openModal({ kind: 'request-records', patientId: patient.id, visitId: id })
            }
          >
            Request records
          </button>
        )}
        {patient.since && (
          <button
            type="button"
            className="m-btn"
            onClick={() => {
              closeModal();
              navigate(`${DOCTOR_ROUTES.records}?patient=${encodeURIComponent(patient.id)}`);
            }}
          >
            Shared records
          </button>
        )}
        {(status === 'Confirmed' || status === 'Requested') && (
          <button
            type="button"
            className="m-btn"
            onClick={() => openModal({ kind: 'reschedule', id })}
          >
            Reschedule
          </button>
        )}
        {status === 'Confirmed' && (
          <button type="button" className="m-btn danger" onClick={() => cancel(visit)}>
            Cancel appointment
          </button>
        )}
        {status === 'Requested' && (
          <>
            <button type="button" className="m-btn danger" onClick={() => reject(visit)}>
              Reject
            </button>
            <button
              type="button"
              className="m-btn primary"
              onClick={() => {
                closeModal();
                approve(visit);
              }}
            >
              Accept
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}

interface SlotPickerProps {
  date: string;
  time: string;
  ignoreId?: string;
  onChange: (date: string, time: string) => void;
}

function SlotPicker({ date, time, ignoreId, onChange }: SlotPickerProps) {
  const { availability, visits } = useDoctor();
  const slots = slotsOn(availability, visits, date, ignoreId);
  const closed = date && closedReason(availability, date);
  return (
    <>
      <label className="m-field">
        Date
        <input
          type="date"
          min={todayKey()}
          value={date}
          onChange={(event) => onChange(event.target.value, '')}
        />
      </label>
      <div className="m-field">
        <span>Available times</span>
        {slots.length > 0 && (
          <div className="sl d-slots">
            {slots.map((slot) => (
              <button
                key={slot.time}
                type="button"
                className={slot.time === time ? 'on' : undefined}
                aria-pressed={slot.time === time}
                disabled={!slot.free}
                onClick={() => onChange(date, slot.time)}
              >
                {slot.time}
              </button>
            ))}
          </div>
        )}
        {closed && <p className="booking-hint">{closed} Choose another date.</p>}
        {!closed && date && !slots.some((slot) => slot.free) && (
          <p className="booking-hint">No free times are left on this day.</p>
        )}
      </div>
    </>
  );
}

export function BookModal({ patientId = '', date = '' }: { patientId?: string; date?: string }) {
  const { patients, availability, visits, bookVisit, closeModal, notify, patientById } =
    useDoctor();
  const [patient, setPatient] = useState(patientId);
  const [type, setType] = useState<VisitType>('Consultation');
  const [slot, setSlot] = useState(() => ({
    date: date || firstOpenDay(availability, visits),
    time: '',
  }));
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = bookVisit({ patientId: patient, ...slot, type, reason });
    if (problem) {
      setError(problem);
      return;
    }
    closeModal();
    notify(`Appointment booked with ${patientById(patient)?.name}.`);
  };

  return (
    <Modal title="Book appointment" onClose={closeModal}>
      <form onSubmit={submit} noValidate>
        <div className="m-field">
          <span>Patient</span>
          <Dropdown
            className="dropdown-modal"
            ariaLabel="Patient"
            value={patient}
            options={[
              { label: 'Choose a patient', value: '' },
              ...patients.map((item) => ({ label: `${item.name} (${item.pid})`, value: item.id })),
            ]}
            onChange={(value) => {
              setPatient(value);
              setError('');
            }}
          />
        </div>
        <div className="m-field">
          <span>Visit type</span>
          <Dropdown
            className="dropdown-modal"
            ariaLabel="Visit type"
            value={type}
            options={VISIT_TYPES.map((item) => ({ label: item, value: item }))}
            onChange={(value) => setType(value as VisitType)}
          />
        </div>
        <label className="m-field">
          Reason for appointment
          <input
            maxLength={300}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setError('');
            }}
          />
        </label>
        <SlotPicker
          {...slot}
          onChange={(nextDate, time) => {
            setSlot({ date: nextDate, time });
            setError('');
          }}
        />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="m-actions">
          <button type="button" className="m-btn" onClick={closeModal}>
            Cancel
          </button>
          <button type="submit" className="m-btn primary">
            Book appointment
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function RescheduleModal({ id }: { id: string }) {
  const { visits, availability, patientById, rescheduleVisit, closeModal, notify } = useDoctor();
  const visit = visits.find((item) => item.id === id);
  const [slot, setSlot] = useState(() => ({ date: firstOpenDay(availability, visits), time: '' }));
  const [error, setError] = useState('');
  if (!visit) return null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = rescheduleVisit(id, slot.date, slot.time);
    if (problem) {
      setError(problem);
      return;
    }
    closeModal();
    notify(`Appointment moved to ${formatDay(slot.date)} at ${slot.time}.`);
  };

  return (
    <Modal title="Reschedule appointment" onClose={closeModal}>
      <form onSubmit={submit} noValidate>
        <p className="d-note">
          <Icon name="info" />
          {patientById(visit.patientId)?.name}, currently {formatDay(visit.date)} at {visit.time}.
          {visit.status === 'Requested' && ' Choosing a new time also confirms the request.'}
        </p>
        <SlotPicker
          {...slot}
          ignoreId={id}
          onChange={(date, time) => {
            setSlot({ date, time });
            setError('');
          }}
        />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="m-actions">
          <button type="button" className="m-btn" onClick={closeModal}>
            Cancel
          </button>
          <button type="submit" className="m-btn primary">
            Save new time
          </button>
        </div>
      </form>
    </Modal>
  );
}
