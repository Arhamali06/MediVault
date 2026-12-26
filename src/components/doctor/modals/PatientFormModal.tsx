import { useState, type FormEvent } from 'react';
import { useDoctor } from '../../../context/DoctorStore';
import type { PatientStatus } from '../../../types/doctor';
import { Icon } from '../../patient/icons/Icon';
import { Dropdown } from '../../patient/ui/Dropdown';
import { Modal } from '../../patient/ui/Modal';

/** The doctor's own notes about a patient. Personal details can only be changed by the patient. */
export function PatientFormModal({ id }: { id: string }) {
  const { patients, saveNote, closeModal, notify } = useDoctor();
  const patient = patients.find((item) => item.id === id);
  const [status, setStatus] = useState<PatientStatus>(patient?.status ?? 'Active');
  const [conditions, setConditions] = useState(patient?.conditions.join(', ') ?? '');
  const [error, setError] = useState('');
  if (!patient) return null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const list = conditions
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const problem = saveNote(id, { status, conditions: [...new Set(list)] });
    if (problem) {
      setError(problem);
      return;
    }
    closeModal();
    notify('Your notes were updated.');
  };

  return (
    <Modal title={`Notes about ${patient.name}`} onClose={closeModal}>
      <form onSubmit={submit} noValidate>
        <p className="d-note">
          <Icon name="info" />
          Only you see these notes. Personal details are managed by the patient.
        </p>
        <div className="m-field">
          <span>Status</span>
          <Dropdown
            className="dropdown-modal"
            ariaLabel="Status"
            value={status}
            options={['Active', 'Follow-up', 'Inactive'].map((value) => ({ label: value, value }))}
            onChange={(value) => setStatus(value as PatientStatus)}
          />
        </div>
        <label className="m-field">
          Conditions (separate with commas)
          <input
            value={conditions}
            placeholder="Hypertension, Asthma"
            onChange={(event) => setConditions(event.target.value)}
          />
        </label>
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
            Save changes
          </button>
        </div>
      </form>
    </Modal>
  );
}
