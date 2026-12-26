import { useState, type FormEvent } from 'react';
import { useDoctor } from '../../../context/DoctorStore';
import { CATEGORIES } from '../../../data/mockData';
import { MAX_REQUEST_TEXT } from '../../../services/clinic/requests';
import { byTime, formatDay, statusOf } from '../../../utils/schedule';
import { Dropdown } from '../../patient/ui/Dropdown';
import { Modal } from '../../patient/ui/Modal';

/** Asks one patient for kinds of records. What the patient has is not shown here. */
export function RequestRecordsModal({
  patientId,
  visitId,
}: {
  patientId: string;
  visitId?: string;
}) {
  const { patientById, visits, askForRecords, closeModal, notify } = useDoctor();
  const upcoming = visits
    .filter((visit) => visit.patientId === patientId && statusOf(visit) === 'Confirmed')
    .sort(byTime);
  const [categories, setCategories] = useState<string[]>([]);
  const [detail, setDetail] = useState('');
  const [reason, setReason] = useState('');
  const [appointmentId, setAppointmentId] = useState(visitId ?? upcoming[0]?.id ?? '');
  const [error, setError] = useState('');
  const patient = patientById(patientId);
  if (!patient) return null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = askForRecords({ patientId, categories, detail, reason, appointmentId });
    if (problem) {
      setError(problem);
      return;
    }
    closeModal();
    notify(`Request sent to ${patient.name}.`);
  };

  return (
    <Modal title="Request medical records" onClose={closeModal}>
      <form onSubmit={submit} noValidate>
        <p className="m-text">
          {patient.name} decides which records to share, or can decline. You see nothing until they
          share it.
        </p>
        <fieldset className="share-record-options">
          <legend>Types of records (required)</legend>
          {CATEGORIES.map((category) => (
            <label key={category}>
              <input
                type="checkbox"
                checked={categories.includes(category)}
                onChange={(event) => {
                  const { checked } = event.target;
                  setError('');
                  setCategories((current) =>
                    checked ? [...current, category] : current.filter((item) => item !== category),
                  );
                }}
              />
              {category}
            </label>
          ))}
        </fieldset>
        <label className="m-field">
          Details (optional)
          <input
            maxLength={MAX_REQUEST_TEXT}
            placeholder="For example: ECG from the last 6 months"
            value={detail}
            onChange={(event) => setDetail(event.target.value)}
          />
        </label>
        <label className="m-field">
          Reason (required)
          <textarea
            rows={3}
            maxLength={MAX_REQUEST_TEXT}
            placeholder="Tell the patient why you need these records"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setError('');
            }}
          />
        </label>
        {upcoming.length > 0 && (
          <div className="m-field">
            <span>Needed for</span>
            <Dropdown
              className="dropdown-modal"
              ariaLabel="Appointment the records are needed for"
              value={appointmentId}
              options={[
                ...upcoming.map((visit) => ({
                  label: `Appointment on ${formatDay(visit.date)} at ${visit.time}`,
                  value: visit.id,
                })),
                { label: 'No particular appointment', value: '' },
              ]}
              onChange={(value) => {
                setAppointmentId(value);
                setError('');
              }}
            />
          </div>
        )}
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
            Send request
          </button>
        </div>
      </form>
    </Modal>
  );
}
