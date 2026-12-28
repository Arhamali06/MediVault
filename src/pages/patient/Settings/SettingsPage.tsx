import { ProfileForm } from '../../../components/patient/profile/ProfileForm';
import { useEffect, useState } from 'react';
import { useApp } from '../../../context/AppStore';
import { useLogoutRequest } from '../../../hooks/useLogoutRequest';
import { usePasswordChange } from '../../../hooks/usePasswordChange';
import { Icon } from '../../../components/patient/icons/Icon';
import { images } from '../../../assets';
import { downloadCsv } from '../../../utils/downloadCsv';
import { getInitials } from '../../../utils/initials';
import * as rule from '../../../utils/validation/rules';
import './SettingsPage.css';

const TOGGLES = [
  { key: 'appointmentReminders', label: 'Appointment notifications' },
  { key: 'accessActivity', label: 'Record sharing notifications' },
  { key: 'assistantAccess', label: 'Allow assistant to use record metadata' },
] as const;

export default function SettingsPage() {
  const {
    profile,
    saveProfile,
    preferences,
    setPreferences,
    theme,
    setTheme,
    notify,
    openModal,
    clearAllData,
    records,
  } = useApp();
  const [displayName, setDisplayName] = useState(profile.displayName);
  // Edited as a draft; only "Save Emergency Contact" stores it.
  const [emergency, setEmergency] = useState({
    name: preferences.emergencyName,
    phone: preferences.emergencyPhone,
  });
  const [emergencyError, setEmergencyError] = useState('');
  const editEmergency = (change: Partial<typeof emergency>) => {
    setEmergency((current) => ({ ...current, ...change }));
    setEmergencyError('');
  };
  const storeEmergency = (name: string, phone: string) => {
    setEmergency({ name, phone });
    setEmergencyError('');
    setPreferences({ emergencyName: name, emergencyPhone: phone });
  };
  const saveEmergency = () => {
    const problem = rule.fullName(emergency.name) ?? rule.phone(emergency.phone);
    if (problem) {
      setEmergencyError(problem);
      return;
    }
    storeEmergency(emergency.name.trim(), emergency.phone.trim());
    notify('Emergency contact saved in this browser.');
  };
  const password = usePasswordChange(() =>
    notify('Password changed. Use the new one the next time you sign in.'),
  );

  useEffect(() => {
    setDisplayName(profile.displayName);
  }, [profile.displayName]);

  // Changed in another tab: show the newer values.
  useEffect(() => {
    setEmergency({ name: preferences.emergencyName, phone: preferences.emergencyPhone });
  }, [preferences.emergencyName, preferences.emergencyPhone]);

  const askDeleteAccount = () =>
    openModal({
      kind: 'confirm',
      title: 'Continue to account deletion?',
      message:
        'Deleting an account needs the server, which is not part of this version yet. Continue to the final confirmation?',
      confirmLabel: 'Continue',
      danger: true,
      onConfirm: () =>
        openModal({
          kind: 'confirm',
          title: 'Final confirmation: delete account',
          message:
            'Your account will not be deleted: this version has no server that could do it. Use "Clear All Data" to remove your records and appointments from this browser.',
          confirmLabel: 'Confirm',
          danger: true,
          onConfirm: () =>
            notify('Your account was not deleted. This needs the server, which comes later.'),
        }),
    });
  const clearData = () =>
    openModal({
      kind: 'confirm',
      title: 'Clear all data?',
      message:
        'This clears your medical records and uploaded files, appointments, sharing entries, notifications, and chat from this browser. Doctors keep the appointments they accepted; upcoming ones are cancelled. Your profile, medical history, emergency contact, saved doctors, and preferences stay.',
      confirmLabel: 'Clear data',
      danger: true,
      onConfirm: () => {
        clearAllData();
        notify('Records, appointments, shares, notifications, and chat were cleared.');
      },
    });
  const downloadRecords = () => {
    downloadCsv(
      'medivault-records.csv',
      ['Title', 'Provider', 'Record date', 'Uploaded', 'Category', 'Description', 'Status'],
      records.map((record) => [
        record.title,
        record.provider,
        record.recordDate,
        record.uploadedAt,
        record.category,
        record.description,
        record.status,
      ]),
    );
    notify('Medical records exported as CSV.');
  };
  const logout = useLogoutRequest();
  return (
    <>
      <section className="sb2">
        <div className="me">
          <span className="me-initials" aria-hidden="true">
            {getInitials(profile.fullName)}
          </span>
        </div>
        <div className="profile-identity">
          <h2>{profile.fullName}</h2>
          <div className="pid">{profile.email}</div>
        </div>
        <button className="eb" type="button" onClick={() => openModal({ kind: 'edit-profile' })}>
          <Icon name="pen" /> Edit Profile
        </button>
      </section>
      <section className="g7">
        <div className="col2">
          <div className="card pc2" id="personal-information">
            <div className="ph">
              <div className="pi">
                <Icon name="person" />
              </div>
              <div>
                <h3>Personal Information</h3>
                <small>Update your personal details and contact information.</small>
              </div>
            </div>
            <ProfileForm />
          </div>
          <div className="card pc2">
            <div className="ph">
              <div className="pi">
                <Icon name="users" />
              </div>
              <div>
                <h3>Emergency Contact</h3>
                <small>Stored locally; not used for emergency response.</small>
              </div>
            </div>
            <div className="ff">
              <label className="fld">
                <Icon name="user" />
                <span>
                  <small>Contact Name</small>
                  <input
                    value={emergency.name}
                    onChange={(event) => editEmergency({ name: event.target.value })}
                  />
                </span>
              </label>
              <label className="fld">
                <Icon name="phone" />
                <span>
                  <small>Contact Phone</small>
                  <input
                    type="tel"
                    value={emergency.phone}
                    onChange={(event) => editEmergency({ phone: event.target.value })}
                  />
                </span>
              </label>
            </div>
            {emergencyError && (
              <p className="form-error" role="alert">
                {emergencyError}
              </p>
            )}
            <div className="emergency-actions">
              <button type="button" className="sv" onClick={saveEmergency}>
                Save Emergency Contact
              </button>
              <button
                type="button"
                className="cn"
                onClick={() => {
                  storeEmergency('', '');
                  notify('Emergency contact removed.');
                }}
              >
                Remove emergency contact
              </button>
            </div>
          </div>
          <div className="card pc2">
            <div className="ph">
              <div className="pi">
                <Icon name="lock" />
              </div>
              <div>
                <h3>Security</h3>
                <small>Use at least 8 characters.</small>
              </div>
            </div>
            <form className="password-form" onSubmit={password.submit} noValidate>
              <label className="m-field">
                Current password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password.form.current}
                  onChange={(event) => password.set('current', event.target.value)}
                />
              </label>
              <label className="m-field">
                New password
                <input
                  type="password"
                  autoComplete="new-password"
                  value={password.form.next}
                  onChange={(event) => password.set('next', event.target.value)}
                />
              </label>
              <label className="m-field">
                Confirm new password
                <input
                  type="password"
                  autoComplete="new-password"
                  value={password.form.confirm}
                  onChange={(event) => password.set('confirm', event.target.value)}
                />
              </label>
              {password.error && (
                <p className="form-error" role="alert">
                  {password.error}
                </p>
              )}
              <button className="sv" type="submit" disabled={password.saving}>
                {password.saving ? 'Changing...' : 'Change Password'}
              </button>
            </form>
          </div>
        </div>
        <div className="col2">
          <div className="card ap2">
            <img className="im" src={images.settingsLaptop} alt="" />
            <div className="ph">
              <div className="pi">
                <Icon name="pal" />
              </div>
              <div>
                <h3>Appearance Settings</h3>
                <small>Theme changes apply across the application.</small>
              </div>
            </div>
            <div className="in">
              <h4>Theme Preference</h4>
              <div className="th">
                <button
                  className={theme === 'light' ? 'on' : ''}
                  aria-pressed={theme === 'light'}
                  onClick={() => setTheme('light')}
                >
                  <Icon name="sun" />
                  Light
                </button>
                <button
                  className={theme === 'dark' ? 'on' : ''}
                  aria-pressed={theme === 'dark'}
                  onClick={() => setTheme('dark')}
                >
                  <Icon name="moon" />
                  Dark
                </button>
              </div>
              <h4>Display Name</h4>
              <label className="dn">
                <input
                  aria-label="Display name"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder={profile.fullName}
                />
                <Icon name="pen" />
              </label>
              <button
                type="button"
                className="sv"
                onClick={() => {
                  const saved = { ...profile, displayName: displayName.trim() };
                  notify(saveProfile(saved) ?? 'Display name saved.');
                }}
              >
                Save Display Name
              </button>
            </div>
          </div>
          <div className="card pc2 preference-card">
            <div className="ph">
              <div className="pi">
                <Icon name="bellp" />
              </div>
              <div>
                <h3>Notifications &amp; Privacy</h3>
                <small>Preferences are saved in this browser.</small>
              </div>
            </div>
            {TOGGLES.map(({ key, label }) => (
              <label className="preference-toggle" key={key}>
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={preferences[key]}
                  onChange={(event) => setPreferences({ [key]: event.target.checked })}
                />
              </label>
            ))}
            <p className="m-text">
              AI record access has no effect until an AI service is configured.
            </p>
          </div>
          <div className="card pc2">
            <div className="ph">
              <div className="pi">
                <Icon name="bolt" />
              </div>
              <div>
                <h3>Quick Actions</h3>
                <small>Manage the data stored on this device.</small>
              </div>
            </div>
            <div className="qb">
              <button onClick={() => openModal({ kind: 'upload' })}>
                <Icon name="up" />
                Upload Record
              </button>
              <button onClick={downloadRecords}>
                <Icon name="dl" />
                Download Records
              </button>
              <button onClick={clearData}>
                <Icon name="trash" />
                Clear All Data
              </button>
              <button className="rd" onClick={logout}>
                <Icon name="out" />
                Log Out
              </button>
            </div>
          </div>
          <div className="card dz">
            <div className="ph">
              <div className="pi">
                <Icon name="warn" />
              </div>
              <div>
                <h3>Danger Zone</h3>
                <small>These actions only change data in this browser.</small>
              </div>
            </div>
            <button className="db" onClick={clearData}>
              <Icon name="trash" />
              <span>
                <b>Clear All Data</b>
                <small>Remove records, appointments, shares, notifications, and chat.</small>
              </span>
            </button>
            <button className="db" onClick={askDeleteAccount}>
              <Icon name="user" />
              <span>
                <b>Delete Account</b>
                <small>Not available yet: it needs the server.</small>
              </span>
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
