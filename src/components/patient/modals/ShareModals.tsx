import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../../context/AppStore';
import { PATIENT_ROUTES } from '../../../routes/paths';
import {
  HISTORY_CATEGORY,
  MAX_REQUEST_TEXT,
  REQUEST_CLOSED,
} from '../../../services/clinic/requests';
import { MEDICAL_HISTORY, requestStatusOf } from '../../../utils/careStatus';
import { dateKeyFromToday, showDay } from '../../../utils/dates';
import { Dropdown } from '../ui/Dropdown';
import { Modal } from '../ui/Modal';

interface ShareModalProps {
  recordId?: string;
  /** Preselects a doctor. */
  doctorId?: string;
  /** Answers this record request: the doctor is fixed and matching records come first. */
  requestId?: string;
  /** Records that were already ticked before the patient went to upload a missing one. */
  selected?: string[];
}

export function ShareModal({ recordId, doctorId: chosenId, requestId, selected }: ShareModalProps) {
  const {
    records,
    history,
    myDoctors,
    requests,
    appointments,
    addShare,
    openModal,
    closeModal,
    notify,
  } = useApp();
  const navigate = useNavigate();
  const request = requests.find((item) => item.id === requestId);
  const [doctorId, setDoctorId] = useState(request?.doctorId ?? chosenId ?? myDoctors[0]?.id ?? '');
  const [selectedIds, setSelectedIds] = useState<string[]>(
    selected ?? (recordId ? [recordId] : []),
  );
  const toggle = (id: string, checked: boolean) => {
    setError('');
    setSelectedIds((current) =>
      checked ? [...current, id] : current.filter((item) => item !== id),
    );
  };
  const [permission, setPermission] = useState<'View Only' | 'View and Download'>('View Only');
  const [expiresAt, setExpiresAt] = useState(() => dateKeyFromToday(30));
  const [error, setError] = useState('');
  const submit = () => {
    const result = addShare(doctorId, selectedIds, permission, expiresAt, requestId);
    if (result.error) {
      setError(result.error);
      return;
    }
    notify(
      result.updated
        ? 'This was already shared with this doctor. The sharing settings were updated.'
        : 'Record access shared.',
    );
    closeModal();
  };

  if (requestId && (!request || requestStatusOf(request, appointments) !== 'Pending')) {
    return (
      <Modal title="Share medical records" onClose={closeModal}>
        <p className="m-text">{REQUEST_CLOSED} Nothing was shared.</p>
        <div className="m-actions">
          <button type="button" className="m-btn" onClick={closeModal}>
            Close
          </button>
        </div>
      </Modal>
    );
  }
  if (!myDoctors.length) {
    return (
      <Modal title="Share medical records" onClose={closeModal}>
        <p className="m-text">
          You can share records with a doctor after they have accepted an appointment with you.
        </p>
        <div className="m-actions">
          <button type="button" className="m-btn" onClick={closeModal}>
            Close
          </button>
          <button
            type="button"
            className="m-btn primary"
            onClick={() => {
              closeModal();
              navigate(`${PATIENT_ROUTES.appointments}?booking=1`);
            }}
          >
            Request an appointment
          </button>
        </div>
      </Modal>
    );
  }

  const asked = (category: string) => request?.categories.includes(category) ?? false;
  const listed = [...records].sort((a, b) => Number(asked(b.category)) - Number(asked(a.category)));

  return (
    <Modal title="Share medical records" onClose={closeModal}>
      {request ? (
        <div className="request-summary">
          <b>{request.doctorName} asks for:</b> {request.categories.join(', ')}
          {request.detail && ` (${request.detail})`}
          <br />
          <b>Reason:</b> {request.reason}
        </div>
      ) : (
        <div className="m-field">
          <span>Choose doctor</span>
          <Dropdown
            className="dropdown-modal"
            ariaLabel="Choose doctor"
            value={doctorId}
            options={myDoctors.map((doctor) => ({
              label: `${doctor.name} · ${doctor.specialty}`,
              value: doctor.id,
            }))}
            onChange={setDoctorId}
          />
        </div>
      )}
      <fieldset className="share-record-options">
        <legend>Select what to share</legend>
        <label>
          <input
            type="checkbox"
            disabled={!history.length}
            checked={selectedIds.includes(MEDICAL_HISTORY)}
            onChange={(event) => toggle(MEDICAL_HISTORY, event.target.checked)}
          />
          <span>
            My medical history{' '}
            <small>
              {history.length
                ? '(diagnoses, allergies and medications, including later changes)'
                : '(nothing added yet)'}
              {asked(HISTORY_CATEGORY) && ' • asked for'}
            </small>
          </span>
        </label>
        {listed.length ? (
          listed.map((record) => (
            <label key={record.id}>
              <input
                type="checkbox"
                checked={selectedIds.includes(record.id)}
                onChange={(event) => toggle(record.id, event.target.checked)}
              />
              <span>
                {record.title} ({showDay(record.recordDate)})
                {asked(record.category) && <small> • {record.category}, asked for</small>}
              </span>
            </label>
          ))
        ) : (
          <p>No records available to share.</p>
        )}
      </fieldset>
      {request && (
        <button
          type="button"
          className="text-button request-upload"
          onClick={() =>
            openModal({
              kind: 'upload',
              answering: { requestId: request.id, selected: selectedIds },
            })
          }
        >
          Upload a missing record
        </button>
      )}
      <div className="m-field">
        <span>Permission</span>
        <Dropdown
          className="dropdown-modal"
          ariaLabel="Sharing permission"
          value={permission}
          options={[
            { label: 'View Only', value: 'View Only' },
            { label: 'View and Download', value: 'View and Download' },
          ]}
          onChange={(value) => {
            if (value === 'View Only' || value === 'View and Download') setPermission(value);
          }}
        />
      </div>
      <label className="m-field">
        Expiration date
        <input
          type="date"
          min={dateKeyFromToday(1)}
          value={expiresAt}
          onChange={(event) => {
            setExpiresAt(event.target.value);
            setError('');
          }}
        />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <p className="m-text">
        {!request && 'Only doctors who accepted an appointment with you are listed. '}
        The doctor sees only what you select, and you can revoke access at any time.
      </p>
      <div className="m-actions">
        <button type="button" className="m-btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          type="button"
          className="m-btn primary"
          disabled={!records.length && !history.length}
          onClick={submit}
        >
          Confirm sharing
        </button>
      </div>
    </Modal>
  );
}

export function DeclineRequestModal({ id }: { id: string }) {
  const { requests, declineRequest, closeModal, notify } = useApp();
  const [message, setMessage] = useState('');
  const request = requests.find((item) => item.id === id);
  if (!request) return null;
  return (
    <Modal title="Decline this request?" onClose={closeModal}>
      <p className="m-text">
        {request.doctorName} will be told that you declined. Your appointment does not change.
      </p>
      <label className="m-field">
        Message to the doctor (optional)
        <textarea
          rows={3}
          maxLength={MAX_REQUEST_TEXT}
          placeholder="For example: I do not have this report"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
        />
      </label>
      <div className="m-actions">
        <button type="button" className="m-btn" onClick={closeModal}>
          Keep request
        </button>
        <button
          type="button"
          className="m-btn danger"
          onClick={() => {
            notify(declineRequest(id, message) ?? 'Request declined.');
            closeModal();
          }}
        >
          Decline request
        </button>
      </div>
    </Modal>
  );
}
