import { useState, type FormEvent } from 'react';
import { useApp, type PatientProfile } from '../../../context/AppStore';
import { Dropdown, type DropdownOption } from '../ui/Dropdown';
import { Icon } from '../icons/Icon';

interface ProfileFormProps {
  onDone?: () => void;
  onCancel?: () => void;
}

export function ProfileForm({ onDone, onCancel }: ProfileFormProps) {
  const { profile, saveProfile, notify } = useApp();
  const [form, setForm] = useState<PatientProfile>(profile);
  const today = new Date();
  const maxBirthDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  const update = (key: keyof PatientProfile, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const today = new Date();
    const todayValue = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
    if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      notify('Enter a full name and a valid email address.');
      return;
    }
    if (form.dateOfBirth && form.dateOfBirth > todayValue) {
      notify('Date of birth cannot be in the future.');
      return;
    }
    saveProfile({
      ...form,
      fullName,
      email,
      displayName: form.displayName.trim() === profile.fullName ? '' : form.displayName.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
    });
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
              autoFocus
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
              max={maxBirthDate}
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
      <div className="m-actions">
        <button
          type="button"
          className="m-btn"
          onClick={() => {
            setForm(profile);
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
