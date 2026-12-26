import { useEffect, useRef, useState, type FormEvent } from 'react';
import { DoctorPhoto } from '../../../components/doctor/ui/Avatars';
import { CardHead } from '../../../components/doctor/ui/Bits';
import { Icon } from '../../../components/patient/icons/Icon';
import type { IconName } from '../../../components/patient/icons/iconNames';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import { VerificationBadge } from '../../../components/patient/ui/VerificationBadge';
import { useDoctor } from '../../../context/DoctorStore';
import { SPECIALIZATION_OPTIONS, experienceProblem, toOptions } from '../../../data/doctorOptions';
import { useDoctorLogout } from '../../../hooks/useDoctorLogout';
import type { DoctorPreferences } from '../../../types/doctor';
import { downloadRecordList } from '../../../utils/downloadText';
import { resizePhoto } from '../../../utils/resizePhoto';
import * as rule from '../../../utils/validation/rules';

const PREFERENCES: { key: keyof DoctorPreferences; label: string }[] = [
  { key: 'appointmentReminders', label: 'Appointment reminders' },
  { key: 'recordAlerts', label: 'Patient record access alerts' },
  { key: 'productUpdates', label: 'Product updates' },
  { key: 'assistantNotifications', label: 'AI assistant notifications' },
  { key: 'assistantUsesRecords', label: 'Allow assistant to use record metadata' },
  { key: 'shareActivity', label: 'Share activity with other doctors' },
];
const PASSWORD_ROWS = [
  { field: 'current', label: 'Current Password' },
  { field: 'next', label: 'New Password' },
  { field: 'confirm', label: 'Confirm New Password' },
] as const;
const MAX_PHOTO_SIZE = 10 * 1024 * 1024;

export default function SettingsPage() {
  const {
    profile,
    saveProfile,
    preferences,
    setPreference,
    clearPreferences,
    patients,
    getDownloadable,
    theme,
    setTheme,
    openModal,
    notify,
  } = useDoctor();
  const requestLogout = useDoctorLogout();
  const photoInput = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [nameError, setNameError] = useState('');
  const [hospital, setHospital] = useState(profile.hospital);
  useEffect(() => setDisplayName(profile.displayName), [profile.displayName]);
  useEffect(() => setHospital(profile.hospital), [profile.hospital]);
  const [qualifications, setQualifications] = useState(profile.qualifications);
  const [experience, setExperience] = useState(String(profile.experience));
  useEffect(() => setQualifications(profile.qualifications), [profile.qualifications]);
  useEffect(() => setExperience(String(profile.experience)), [profile.experience]);

  const saveDisplayName = (event: FormEvent) => {
    event.preventDefault();
    const problem = rule.fullName(displayName)?.replace('Full name', 'Display name');
    setNameError(problem ?? '');
    if (problem) return;
    saveProfile({ displayName: displayName.trim() });
    notify('Appearance settings saved.');
  };
  const saveHospital = () => {
    const clean = hospital.trim();
    if (!clean) setHospital(profile.hospital);
    else if (clean !== profile.hospital) {
      saveProfile({ hospital: clean });
      notify('Hospital / clinic updated.');
    }
  };
  const saveQualifications = () => {
    const clean = qualifications.trim();
    if (!clean) setQualifications(profile.qualifications);
    else if (clean !== profile.qualifications) {
      saveProfile({ qualifications: clean });
      notify('Qualifications updated.');
    }
  };
  const saveExperience = () => {
    const problem = experienceProblem(experience);
    if (problem) {
      setExperience(String(profile.experience));
      notify(`${problem}.`);
    } else if (Number(experience) !== profile.experience) {
      saveProfile({ experience: Number(experience) });
      notify('Experience updated.');
    }
  };
  const changePhoto = async (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      notify('Use a JPG, PNG, or WebP photo.');
      return;
    }
    if (file.size > MAX_PHOTO_SIZE) {
      notify('The maximum photo size is 10 MB.');
      return;
    }
    try {
      saveProfile({ photo: await resizePhoto(file) });
      notify('Profile photo updated.');
    } catch {
      notify('This photo could not be read. Try another file.');
    }
  };
  const pickPhoto = () => photoInput.current?.click();

  const fact = (label: string, value: string, icon?: IconName) => (
    <div className="d-fact">
      {icon && <Icon name={icon} />}
      <div>
        <small>{label}</small>
        <b>{value}</b>
      </div>
    </div>
  );

  return (
    <>
      <section className="hero d-hero d-settings-hero">
        <div className="d-hero-photo">
          <DoctorPhoto size={112} />
          <s>
            <Icon name="check" />
          </s>
        </div>
        <div className="d-hero-text">
          <h2>
            {profile.name} {profile.verification === 'Verified' && <Icon name="seal" />}
          </h2>
          <b>{[profile.specialty, profile.address].filter(Boolean).join(' • ')}</b>
          <p>Manage your professional profile and customize your MediVault experience.</p>
        </div>
        <button
          type="button"
          className="d-edit"
          onClick={() => openModal({ kind: 'edit-profile' })}
        >
          <Icon name="pen" /> Edit Profile
        </button>
      </section>

      <section className="d-set-top">
        <div className="card d-pad">
          <CardHead
            icon="person"
            title="Profile Information"
            text="Update your personal and professional details."
          />
          <div className="d-info">
            <div className="d-info-photo">
              <DoctorPhoto />
              <button type="button" aria-label="Change profile photo" onClick={pickPhoto}>
                <Icon name="cam" />
              </button>
              <input
                ref={photoInput}
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp"
                aria-label="Profile photo file"
                onChange={(event) => {
                  void changePhoto(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
            </div>
            <div className="d-info-facts">
              {fact('Full Name', profile.name)}
              {fact('Phone Number', profile.phone, 'phone')}
              {fact('Specialization', profile.specialty)}
              {fact('Email Address', profile.email, 'mail')}
              {fact('License Number', profile.licenseNumber)}
              {fact('Clinic Address', profile.address, 'pin')}
              {fact('Qualifications', profile.qualifications)}
              {fact('Experience', `${profile.experience} years`)}
            </div>
          </div>
        </div>

        <form className="card d-pad" onSubmit={saveDisplayName} noValidate>
          <CardHead
            icon="pal"
            title="Appearance Settings"
            text="Customize the look and feel of your dashboard."
          />
          <b className="d-label">Theme Preference</b>
          <div className="d-theme">
            {(['light', 'dark'] as const).map((value) => (
              <button
                key={value}
                type="button"
                className={theme === value ? 'on' : undefined}
                aria-pressed={theme === value}
                onClick={() => setTheme(value)}
              >
                <Icon name={value === 'light' ? 'sun' : 'moon'} />
                {value === 'light' ? 'Light' : 'Dark'}
              </button>
            ))}
          </div>
          <label className="d-label">
            Display Name
            <span className="d-input">
              <input
                value={displayName}
                aria-invalid={Boolean(nameError)}
                onChange={(event) => {
                  setDisplayName(event.target.value);
                  setNameError('');
                }}
              />
              <Icon name="pen" />
            </span>
          </label>
          {nameError && (
            <p className="form-error" role="alert">
              {nameError}
            </p>
          )}
          <button
            type="submit"
            className="btn d-save"
            disabled={displayName.trim() === profile.displayName}
          >
            Save Changes
          </button>
        </form>

        <div className="card d-pad">
          <CardHead
            icon="bellp"
            title="Notifications & Privacy"
            text="Manage your notification preferences."
          />
          <div className="d-checks">
            {PREFERENCES.map(({ key, label }) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={preferences[key]}
                  onChange={(event) => setPreference(key, event.target.checked)}
                />
                {label}
              </label>
            ))}
          </div>
        </div>
      </section>

      <section className="d-set-foot">
        <div className="d-card d-pad">
          <CardHead
            icon="case"
            title="Professional Details"
            text="Patients see these details in Find Doctors."
          />
          <p className="d-verify">
            <VerificationBadge status={profile.verification} />
            <small>Only an administrator can change the verification status.</small>
          </p>
          <div className="d-two">
            <div className="d-label">
              Specialization
              <div className="d-input">
                <Icon name="steth" />
                <Dropdown
                  ariaLabel="Specialization"
                  value={profile.specialty}
                  options={toOptions(SPECIALIZATION_OPTIONS, profile.specialty)}
                  onChange={(specialty) => {
                    saveProfile({ specialty });
                    notify('Specialization updated.');
                  }}
                />
              </div>
            </div>
            <label className="d-label">
              Years of experience
              <span className="d-input">
                <Icon name="cal" />
                <input
                  inputMode="numeric"
                  value={experience}
                  onChange={(event) => setExperience(event.target.value)}
                  onBlur={saveExperience}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.currentTarget.blur();
                  }}
                />
              </span>
            </label>
            <label className="d-label">
              Qualifications
              <span className="d-input">
                <Icon name="bkm" />
                <input
                  value={qualifications}
                  onChange={(event) => setQualifications(event.target.value)}
                  onBlur={saveQualifications}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.currentTarget.blur();
                  }}
                />
              </span>
            </label>
            <label className="d-label">
              Hospital / Clinic
              <span className="d-input">
                <Icon name="bld" />
                <input
                  value={hospital}
                  onChange={(event) => setHospital(event.target.value)}
                  onBlur={saveHospital}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.currentTarget.blur();
                  }}
                />
              </span>
            </label>
          </div>
        </div>

        <div className="card d-pad">
          <CardHead icon="lock" title="Security" text="Keep your account secure." />
          <div className="d-security">
            {PASSWORD_ROWS.map(({ field, label }) => (
              <div key={field}>
                <Icon name="lock" />
                <span>{label}</span>
                <i aria-hidden="true">•••••••</i>
                <button
                  type="button"
                  aria-label={`Change: ${label}`}
                  onClick={() => openModal({ kind: 'password', field })}
                >
                  Change
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="card d-pad">
          <CardHead icon="bolt" title="Quick Actions" text="Perform common actions quickly." />
          <div className="d-tiles">
            <button type="button" onClick={pickPhoto}>
              <Icon name="up" /> Upload Profile Photo
            </button>
            <button
              type="button"
              onClick={() => {
                const allowed = getDownloadable();
                if (!allowed.length) {
                  notify('No patient has shared a record with download permission.');
                  return;
                }
                downloadRecordList(allowed, patients);
                notify('List of the records you may download was saved.');
              }}
            >
              <Icon name="dl" /> Download Reports
            </button>
            <button
              type="button"
              onClick={() =>
                openModal({
                  kind: 'confirm',
                  title: 'Clear preferences?',
                  message:
                    'Notification and privacy settings and the theme go back to their defaults. Your profile, patients and appointments stay.',
                  confirmLabel: 'Clear preferences',
                  danger: true,
                  onConfirm: () => {
                    clearPreferences();
                    notify('Preferences were reset.');
                  },
                })
              }
            >
              <Icon name="trash" /> Clear Preferences
            </button>
            <button type="button" onClick={requestLogout}>
              <Icon name="out" /> Log Out
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
