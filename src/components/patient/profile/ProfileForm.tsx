import { useState, type FormEvent } from 'react';
import { useApp, type PatientProfile } from '../../../context/AppStore';
import { Dropdown, type DropdownOption } from '../ui/Dropdown';
import { Icon } from '../icons/Icon';
import { todayKey } from '../../../utils/dates';
import * as rule from '../../../utils/validation/rules';

interface ProfileFormProps {
  /** Focus the first field on open. Only for dialogs: on a page it would steal focus. */
  autoFocus?: boolean;
  onDone?: () => void;
  onCancel?: () => void;
}

/** Takes over newly saved values, but keeps every field the person has edited and not saved yet. */
function mergeSaved(form: PatientProfile, before: PatientProfile, saved: PatientProfile) {
  const merged = { ...form };
  (Object.keys(saved) as (keyof PatientProfile)[]).forEach((key) => {
    if (form[key] === before[key]) merged[key] = saved[key];
  });
  return merged;
}

export function ProfileForm({ autoFocus, onDone, onCancel }: ProfileFormProps) {
  const { profile, saveProfile, notify } = useApp();
  const [form, setForm] = useState<PatientProfile>(profile);
  const [base, setBase] = useState(profile);
  const [error, setError] = useState('');
  if (base !== profile) {
    setBase(profile);
    setForm(mergeSaved(form, base, profile));
  }
  const update = (key: keyof PatientProfile, value: string) => {
    setError('');
    setForm((current) => ({ ...current, [key]: value }));
  };
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fullName = form.fullName.trim();
    const email = form.email.trim();
    // Same rules as sign-up, except that phone and date of birth may be left empty here.
    const problem =
      rule.fullName(fullName) ??
      rule.email(email) ??
      (form.phone.trim() ? rule.phone(form.phone) : undefined) ??
      (form.dateOfBirth ? rule.dateOfBirth(form.dateOfBirth) : undefined);
    if (problem) {
      setError(problem);
      return;
    }
    const saved: PatientProfile = {
      ...form,
      fullName,
      email,
      displayName: form.displayName.trim() === profile.fullName ? '' : form.displayName.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
    };
    const refused = saveProfile(saved);
    if (refused) {
      setError(refused);
      return;
    }
    setForm(saved);
    notify('Profile saved.');
    onDone?.();
  };
  const genderOptions: DropdownOption[] = [
    { label: 'Prefer not to say', value: 'Prefer not to say' },
    { label: 'Female', value: 'Female' },
    { label: 'Male', value: 'Male' },
    { label: 'Other', value: 'Other' },
  ];
  const bloodGroupOptions: DropdownOption[] = [
    { label: 'Not provided', value: '' },
    ...['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => ({
      label: group,
      value: group,
    })),
  ];

  return (
    <form className="profile-edit-form" onSubmit={save}>
      <div className="ff">
        <label className="fld">
          <Icon name="user" />
          <span>
            <small>Full Name</small>
            <input
              autoFocus={autoFocus}
              required
              value={form.fullName}
              onChange={(event) => update('fullName', event.target.value)}
            />
          </span>
        </label>
        <label className="fld">
          <Icon name="mail" />
          <span>
            <small>Email Address</small>
            <input
              type="email"
              required
              value={form.email}
              onChange={(event) => update('email', event.target.value)}
            />
          </span>
        </label>
        <label className="fld">
          <Icon name="phone" />
          <span>
            <small>Phone Number</small>
            <input
              type="tel"
              value={form.phone}
              onChange={(event) => update('phone', event.target.value)}
            />
          </span>
        </label>
        <label className="fld">
          <Icon name="cald" />
          <span>
            <small>Date of Birth</small>
            <input
              type="date"
              max={todayKey()}
              value={form.dateOfBirth}
              onChange={(event) => update('dateOfBirth', event.target.value)}
            />
          </span>
        </label>
        <div className="fld">
          <Icon name="user" />
          <span>
            <small>Gender</small>
            <Dropdown
              ariaLabel="Gender"
              value={form.gender}
              options={genderOptions}
              onChange={(value) => update('gender', value)}
            />
          </span>
        </div>
        <div className="fld">
          <Icon name="drop" />
          <span>
            <small>Blood Group</small>
            <Dropdown
              ariaLabel="Blood group"
              value={form.bloodGroup}
              options={bloodGroupOptions}
              onChange={(value) => update('bloodGroup', value)}
            />
          </span>
        </div>
        <label className="fld profile-address">
          <Icon name="pin" />
          <span>
            <small>Address</small>
            <input
              value={form.address}
              onChange={(event) => update('address', event.target.value)}
            />
          </span>
        </label>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="m-actions">
        <button
          type="button"
          className="m-btn"
          onClick={() => {
            setForm(profile);
            setError('');
            onCancel?.();
          }}
        >
          Cancel
        </button>
        <button type="submit" className="m-btn primary">
          Save Changes
        </button>
      </div>
    </form>
  );
}
