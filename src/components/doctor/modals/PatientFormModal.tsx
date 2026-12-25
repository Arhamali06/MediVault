import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDoctor, type PatientDraft } from '../../../context/DoctorStore';
import { DOCTOR_ROUTES } from '../../../routes/paths';
import type { PatientStatus } from '../../../types/doctor';
import { todayKey } from '../../../utils/dates';
import * as rule from '../../../utils/validation/rules';
import { Dropdown } from '../../patient/ui/Dropdown';
import { Modal } from '../../patient/ui/Modal';

const options = (values: string[]) => values.map((value) => ({ label: value, value }));

/** Adds a patient, or edits the one with `id`. */
export function PatientFormModal({ id }: { id?: string }) {
  const { patientById, savePatient, closeModal, notify } = useDoctor();
  const navigate = useNavigate();
  const patient = id ? patientById(id) : undefined;
  const [form, setForm] = useState({
    name: patient?.name ?? '',
    gender: patient?.gender ?? 'Female',
    dateOfBirth: patient?.dateOfBirth ?? '',
    phone: patient?.phone ?? '',
    email: patient?.email ?? '',
    city: patient?.city ?? '',
    status: patient?.status ?? 'Active',
    conditions: patient?.conditions.join(', ') ?? '',
  });
  const [error, setError] = useState('');
  const set = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError('');
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem =
      rule.fullName(form.name) ??
      rule.dateOfBirth(form.dateOfBirth) ??
      rule.phone(form.phone) ??
      rule.email(form.email) ??
      rule.required(form.city, 'City');
    if (problem) {
      setError(problem);
      return;
    }
    const draft: PatientDraft = {
      name: form.name.trim(),
      gender: form.gender as PatientDraft['gender'],
      dateOfBirth: form.dateOfBirth,
      phone: form.phone.trim(),
      email: form.email.trim(),
      city: form.city.trim(),
      status: form.status as PatientStatus,
      conditions: [
        ...new Set(
          form.conditions
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),
        ),
      ],
    };
    const savedId = savePatient(draft, id);
    closeModal();
    notify(id ? 'Patient details updated.' : `${draft.name} was added to your patients.`);
    if (!id) navigate(`${DOCTOR_ROUTES.patients}?patient=${encodeURIComponent(savedId)}`);
  };

  const input = (key: 'name' | 'phone' | 'email' | 'city', label: string, type = 'text') => (
    <label className="m-field">
      {label}
      <input type={type} value={form[key]} onChange={(event) => set(key, event.target.value)} />
    </label>
  );

  return (
    <Modal title={id ? 'Edit patient' : 'Add patient'} onClose={closeModal}>
      <form onSubmit={submit} noValidate>
        {input('name', 'Full name')}
        <div className="d-two">
          <div className="m-field">
            <span>Gender</span>
            <Dropdown
              className="dropdown-modal"
              ariaLabel="Gender"
              value={form.gender}
              options={options(['Female', 'Male'])}
              onChange={(value) => set('gender', value)}
            />
          </div>
          <label className="m-field">
            Date of birth
            <input
              type="date"
              max={todayKey()}
              value={form.dateOfBirth}
              onChange={(event) => set('dateOfBirth', event.target.value)}
            />
          </label>
        </div>
        <div className="d-two">
          {input('phone', 'Phone number', 'tel')}
          {input('email', 'Email address', 'email')}
        </div>
        <div className="d-two">
          {input('city', 'City')}
          <div className="m-field">
            <span>Status</span>
            <Dropdown
              className="dropdown-modal"
              ariaLabel="Status"
              value={form.status}
              options={options(['Active', 'Follow-up', 'Inactive'])}
              onChange={(value) => set('status', value)}
            />
          </div>
        </div>
        <label className="m-field">
          Conditions (separate with commas)
          <input
            value={form.conditions}
            placeholder="Hypertension, Asthma"
            onChange={(event) => set('conditions', event.target.value)}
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
            {id ? 'Save changes' : 'Add patient'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
