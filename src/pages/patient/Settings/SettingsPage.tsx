import { ProfileForm } from '../../../components/patient/profile/ProfileForm';
import { useEffect, useState, type FormEvent } from 'react';
import { useApp } from '../../../context/AppStore';
import { PATIENT_ARHAM } from '../../../data/clinicSeed';
import { useAuth } from '../../../hooks/useAuth';
import { useLogoutRequest } from '../../../hooks/useLogoutRequest';
import { Icon } from '../../../components/patient/icons/Icon';
import { images } from '../../../assets';
import * as rule from '../../../utils/validation/rules';
import './SettingsPage.css';

interface Preferences {
  appointmentReminders: boolean;
  accessActivity: boolean;
  productUpdates: boolean;
  profileVisible: boolean;
  assistantAccess: boolean;
  emergencyName: string;
  emergencyPhone: string;
}

const DEFAULT_PREFERENCES: Preferences = {
  appointmentReminders: true,
  accessActivity: true,
  productUpdates: false,
  profileVisible: false,
  assistantAccess: true,
  emergencyName: '',
  emergencyPhone: '',
};
const PREF_KEY = 'medivault-preferences';
/** Every patient has their own; the first demo patient keeps the key of earlier versions. */
const preferenceKey = (patientId = ''): string =>
  patientId === PATIENT_ARHAM ? PREF_KEY : `${PREF_KEY}-${patientId}`;

function readPreferences(key: string): Preferences {
  try {
    const raw = localStorage.getItem(key);
    return raw
      ? { ...DEFAULT_PREFERENCES, ...(JSON.parse(raw) as Partial<Preferences>) }
      : DEFAULT_PREFERENCES;
  } catch (error) {
    console.error('Unable to load MediVault preferences.', error);
    return DEFAULT_PREFERENCES;
  }
}

export default function SettingsPage() {
  const { profile, saveProfile, theme, setTheme, notify, openModal, clearAllData, records } =
    useApp();
  const prefKey = preferenceKey(useAuth().user?.profileId);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [preferences, setPreferences] = useState(() => readPreferences(prefKey));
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
    setPreferences((current) => ({ ...current, emergencyName: name, emergencyPhone: phone }));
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
  const [password, setPassword] = useState({ current: '', next: '', confirm: '' });
  const [passwordError, setPasswordError] = useState('');
  const updatePreference = (key: keyof Preferences, value: string | boolean) =>
    setPreferences((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    setDisplayName(profile.displayName);
  }, [profile.displayName]);

  useEffect(() => {
    try {
      localStorage.setItem(prefKey, JSON.stringify(preferences));
    } catch (error) {
      console.error('Unable to save MediVault preferences.', error);
      notify('Preferences could not be saved in this browser.');
    }
  }, [preferences, prefKey, notify]);

  // Changed in another tab: use the newer values instead of overwriting them later.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== prefKey || !event.newValue) return;
      const next = readPreferences(prefKey);
      setPreferences(next);
      setEmergency({ name: next.emergencyName, phone: next.emergencyPhone });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const submitPassword = (event: FormEvent) => {
    event.preventDefault();
    if (!password.current) {
      setPasswordError('Enter your current password.');
      return;
    }
    if (password.next.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (password.next !== password.confirm) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    setPasswordError('');
    setPassword({ current: '', next: '', confirm: '' });
    notify('Password changes are unavailable because authentication is not configured.');
  };
  const askDeleteAccount = () =>
    openModal({
      kind: 'confirm',
      title: 'Continue to account deletion?',
      message:
        'Account deletion needs an account service, which is not connected yet. Continue to the final confirmation?',
      confirmLabel: 'Continue',
      danger: true,
      onConfirm: () =>
        openModal({
          kind: 'confirm',
          title: 'Final confirmation: delete account',
          message:
            'No account will be deleted because authentication and account deletion are not configured.',
          confirmLabel: 'Confirm',
          danger: true,
          onConfirm: () => notify('Account deletion is unavailable: no backend is configured.'),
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
    const rows = [
      'Title,Provider,Record date,Uploaded,Category,Description,Status',
      ...records.map((record) =>
        [
          record.title,
          record.provider,
          record.recordDate,
          record.uploadedAt,
          record.category,
          record.description,
          record.status,
        ]
          .map((value) => `"${value.replace(/"/g, '""')}"`)
          .join(','),
      ),
    ];
    const url = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'medivault-records.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Medical records exported as CSV.');
  };
  const logout = useLogoutRequest();
  return (
    <>
      <section className="sb2">
        <div className="me">
          <img src={images.profile} alt="" />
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
                <small>Password update requires a configured authentication service.</small>
              </div>
            </div>
            <form className="password-form" onSubmit={submitPassword}>
              <label className="m-field">
                Current password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password.current}
                  onChange={(event) =>
                    setPassword((current) => ({ ...current, current: event.target.value }))
                  }
                />
              </label>
              <label className="m-field">
                New password
                <input
                  type="password"
                  autoComplete="new-password"
                  value={password.next}
                  onChange={(event) =>
                    setPassword((current) => ({ ...current, next: event.target.value }))
                  }
                />
              </label>
              <label className="m-field">
                Confirm new password
                <input
                  type="password"
                  autoComplete="new-password"
                  value={password.confirm}
                  onChange={(event) =>
                    setPassword((current) => ({ ...current, confirm: event.target.value }))
                  }
                />
              </label>
              {passwordError && (
                <p className="form-error" role="alert">
                  {passwordError}
                </p>
              )}
              <button className="sv" type="submit">
                Change Password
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
                  saveProfile({ ...profile, displayName: displayName.trim() });
                  notify('Display name saved.');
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
            {(
              [
                ['appointmentReminders', 'Appointment reminders'],
                ['accessActivity', 'Record access activity'],
                ['productUpdates', 'Product updates'],
                ['profileVisible', 'Profile visible to doctors'],
                ['assistantAccess', 'Allow assistant to use record metadata'],
              ] as [keyof Preferences, string][]
            ).map(([key, label]) => (
              <label className="preference-toggle" key={key}>
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(preferences[key])}
                  onChange={(event) => updatePreference(key, event.target.checked)}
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
                <small>Actions are not connected to a healthcare backend.</small>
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
                <small>Requires a final confirmation; unavailable without authentication.</small>
              </span>
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
