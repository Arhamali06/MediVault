import { useState, type FormEvent } from 'react';
import { useDoctor } from '../../../context/DoctorStore';
import {
  MAX_EXPERIENCE,
  SPECIALIZATION_OPTIONS,
  experienceProblem,
  toOptions,
} from '../../../data/doctorOptions';
import { usePasswordChange } from '../../../hooks/usePasswordChange';
import * as rule from '../../../utils/validation/rules';
import { Dropdown } from '../../patient/ui/Dropdown';
import { Modal } from '../../patient/ui/Modal';
import { VerificationBadge } from '../../patient/ui/VerificationBadge';

type TextField = 'name' | 'qualifications' | 'email' | 'phone' | 'address' | 'hospital';

/** The public profile. The verification status is shown, but only an Admin can change it. */
export function ProfileModal() {
  const { profile, saveProfile, closeModal, notify } = useDoctor();
  const [form, setForm] = useState({ ...profile, experience: String(profile.experience) });
  const [error, setError] = useState('');
  const set = (changes: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...changes }));
    setError('');
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem =
      rule.fullName(form.name) ??
      rule.required(form.qualifications, 'Qualifications') ??
      experienceProblem(form.experience) ??
      rule.email(form.email) ??
      rule.phone(form.phone) ??
      rule.required(form.address, 'Clinic address') ??
      rule.required(form.hospital, 'Hospital or clinic');
    if (problem) {
      setError(problem);
      return;
    }
    const name = form.name.trim();
    const refused = saveProfile({
      name,
      // The display name follows the full name until the doctor chooses a different one.
      displayName: profile.displayName === profile.name ? name : profile.displayName,
      specialty: form.specialty,
      qualifications: form.qualifications.trim(),
      experience: Number(form.experience),
      about: form.about.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      hospital: form.hospital.trim(),
    });
    if (refused) {
      setError(refused);
      return;
    }
    closeModal();
    notify('Profile updated.');
  };

  const input = (key: TextField, label: string, type = 'text') => (
    <label className="m-field">
      {label}
      <input
        type={type}
        value={form[key]}
        onChange={(event) => set({ [key]: event.target.value })}
      />
    </label>
  );

  return (
    <Modal title="Edit profile" onClose={closeModal}>
      <form onSubmit={submit} noValidate>
        <p className="d-note">
          <VerificationBadge status={profile.verification} /> Decided by an administrator.
        </p>
        {input('name', 'Full name')}
        {input('qualifications', 'Qualifications')}
        <div className="d-two">
          <div className="m-field">
            <span>Specialization</span>
            <Dropdown
              className="dropdown-modal"
              ariaLabel="Specialization"
              value={form.specialty}
              options={toOptions(SPECIALIZATION_OPTIONS, form.specialty)}
              onChange={(specialty) => set({ specialty })}
            />
          </div>
          <label className="m-field">
            Years of experience
            <input
              type="number"
              min={0}
              max={MAX_EXPERIENCE}
              value={form.experience}
              onChange={(event) => set({ experience: event.target.value })}
            />
          </label>
        </div>
        <label className="m-field">
          Professional details
          <textarea
            rows={3}
            maxLength={400}
            value={form.about}
            onChange={(event) => set({ about: event.target.value })}
          />
        </label>
        <div className="d-two">
          {input('phone', 'Phone number', 'tel')}
          {input('email', 'Email address', 'email')}
        </div>
        <div className="d-two">
          <label className="m-field">
            License number (checked by the administrator)
            <input value={profile.licenseNumber} readOnly disabled />
          </label>
          {input('hospital', 'Hospital / Clinic')}
        </div>
        {input('address', 'Clinic address')}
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

const PASSWORD_FIELDS = [
  { key: 'current', label: 'Current password', autoComplete: 'current-password' },
  { key: 'next', label: 'New password', autoComplete: 'new-password' },
  { key: 'confirm', label: 'Confirm new password', autoComplete: 'new-password' },
] as const;

export function PasswordModal({ field }: { field: 'current' | 'next' | 'confirm' }) {
  const { closeModal, notify } = useDoctor();
  const { form, set, error, saving, submit } = usePasswordChange(() => {
    closeModal();
    notify('Password changed. Use the new one the next time you sign in.');
  });

  return (
    <Modal title="Change password" onClose={closeModal}>
      <form onSubmit={submit} noValidate>
        <p className="m-text">
          Use at least 8 characters. You need the new password the next time you sign in.
        </p>
        {PASSWORD_FIELDS.map(({ key, label, autoComplete }) => (
          <label className="m-field" key={key}>
            {label}
            <input
              type="password"
              autoComplete={autoComplete}
              autoFocus={key === field}
              value={form[key]}
              onChange={(event) => set(key, event.target.value)}
            />
          </label>
        ))}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="m-actions">
          <button type="button" className="m-btn" onClick={closeModal}>
            Cancel
          </button>
          <button type="submit" className="m-btn primary" disabled={saving}>
            {saving ? 'Changing...' : 'Change password'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
