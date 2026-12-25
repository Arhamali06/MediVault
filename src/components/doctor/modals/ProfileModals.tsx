import { useState, type FormEvent } from 'react';
import { useDoctor } from '../../../context/DoctorStore';
import { EXPERIENCE_OPTIONS, SPECIALIZATION_OPTIONS, toOptions } from '../../../data/doctorOptions';
import type { DoctorProfile } from '../../../types/doctor';
import * as rule from '../../../utils/validation/rules';
import { Dropdown } from '../../patient/ui/Dropdown';
import { Modal } from '../../patient/ui/Modal';

export function ProfileModal() {
  const { profile, saveProfile, closeModal, notify } = useDoctor();
  const [form, setForm] = useState<DoctorProfile>(profile);
  const [error, setError] = useState('');
  const set = (key: keyof DoctorProfile, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError('');
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem =
      rule.fullName(form.fullName) ??
      rule.email(form.email) ??
      rule.phone(form.phone) ??
      rule.licenseNumber(form.licenseNumber) ??
      rule.required(form.address, 'Clinic address') ??
      rule.required(form.hospital, 'Hospital or clinic');
    if (problem) {
      setError(problem);
      return;
    }
    const fullName = form.fullName.trim();
    saveProfile({
      fullName,
      // The display name follows the full name until the doctor chooses a different one.
      displayName: profile.displayName === profile.fullName ? fullName : profile.displayName,
      specialization: form.specialization,
      experience: form.experience,
      email: form.email.trim(),
      phone: form.phone.trim(),
      licenseNumber: form.licenseNumber.trim(),
      address: form.address.trim(),
      hospital: form.hospital.trim(),
    });
    closeModal();
    notify('Profile updated.');
  };

  const input = (
    key: 'fullName' | 'email' | 'phone' | 'licenseNumber' | 'address' | 'hospital',
    label: string,
    type = 'text',
  ) => (
    <label className="m-field">
      {label}
      <input type={type} value={form[key]} onChange={(event) => set(key, event.target.value)} />
    </label>
  );
  const select = (key: 'specialization' | 'experience', label: string, values: string[]) => (
    <div className="m-field">
      <span>{label}</span>
      <Dropdown
        className="dropdown-modal"
        ariaLabel={label}
        value={form[key]}
        options={toOptions(values, form[key])}
        onChange={(value) => set(key, value)}
      />
    </div>
  );

  return (
    <Modal title="Edit profile" onClose={closeModal}>
      <form onSubmit={submit} noValidate>
        {input('fullName', 'Full name')}
        <div className="d-two">
          {select('specialization', 'Specialization', SPECIALIZATION_OPTIONS)}
          {select('experience', 'Experience', EXPERIENCE_OPTIONS)}
        </div>
        <div className="d-two">
          {input('phone', 'Phone number', 'tel')}
          {input('email', 'Email address', 'email')}
        </div>
        <div className="d-two">
          {input('licenseNumber', 'License number')}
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
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem =
      (form.current ? undefined : 'Enter your current password') ??
      rule.password(form.next) ??
      (form.next === form.current
        ? 'The new password must be different from the current one'
        : undefined) ??
      rule.confirmPassword(form.next, form.confirm);
    if (problem) {
      setError(problem);
      return;
    }
    closeModal();
    notify('Demo mode: the form is valid, but your sign-in password was not changed.');
  };

  return (
    <Modal title="Change password" onClose={closeModal}>
      <form onSubmit={submit} noValidate>
        <p className="m-text">
          Changing the password needs an account service, which is not connected yet. Your sign-in
          password stays the same.
        </p>
        {PASSWORD_FIELDS.map(({ key, label, autoComplete }) => (
          <label className="m-field" key={key}>
            {label}
            <input
              type="password"
              autoComplete={autoComplete}
              autoFocus={key === field}
              value={form[key]}
              onChange={(event) => {
                setForm((current) => ({ ...current, [key]: event.target.value }));
                setError('');
              }}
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
          <button type="submit" className="m-btn primary">
            Change password
          </button>
        </div>
      </form>
    </Modal>
  );
}
