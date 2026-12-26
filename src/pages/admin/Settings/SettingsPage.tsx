import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminPhoto } from '../../../components/admin/ui/AdminPhoto';
import { CardHead, Switch } from '../../../components/doctor/ui/Bits';
import { Icon } from '../../../components/patient/icons/Icon';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import { ROWS_PER_PAGE } from '../../../context/adminPersistence';
import { useAdmin } from '../../../context/AdminStore';
import { useAdminActions } from '../../../hooks/useAdminActions';
import { IDLE_MINUTES } from '../../../hooks/useIdleSignOut';
import { ADMIN_ROUTES } from '../../../routes/paths';
import type { AdminPreferences } from '../../../types/admin';
import { resizePhoto } from '../../../utils/resizePhoto';
import * as rule from '../../../utils/validation/rules';

type Toggle = {
  [K in keyof AdminPreferences]: AdminPreferences[K] extends boolean ? K : never;
}[keyof AdminPreferences];

const ALERTS: { key: Toggle; label: string; text: string }[] = [
  {
    key: 'verificationAlerts',
    label: 'Doctor verification',
    text: 'New applications and decisions',
  },
  { key: 'userAlerts', label: 'New users', text: 'New patient registrations' },
  {
    key: 'securityAlerts',
    label: 'Security alerts',
    text: 'Suspended accounts and blocked sign-ins',
  },
  { key: 'platformUpdates', label: 'Platform updates', text: 'News about MediVault' },
];
const PASSWORDS = [
  { key: 'current', label: 'Current password', autoComplete: 'current-password' },
  { key: 'next', label: 'New password', autoComplete: 'new-password' },
  { key: 'confirm', label: 'Confirm new password', autoComplete: 'new-password' },
] as const;
const MAX_PHOTO_SIZE = 10 * 1024 * 1024;

export default function SettingsPage() {
  const {
    profile,
    saveProfile,
    preferences,
    setPreference,
    resetPreferences,
    theme,
    setTheme,
    openModal,
    notify,
  } = useAdmin();
  const { requestLogout } = useAdminActions();
  const navigate = useNavigate();
  const photoInput = useRef<HTMLInputElement>(null);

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
  const toggle = ({ key, label, text }: { key: Toggle; label: string; text: string }) => (
    <li key={key}>
      <span>
        <b>{label}</b>
        <small>{text}</small>
      </span>
      <Switch label={label} checked={preferences[key]} onChange={(on) => setPreference(key, on)} />
    </li>
  );

  return (
    <>
      <section className="hero d-hero d-settings-hero">
        <div className="d-hero-photo">
          <AdminPhoto size={96} />
          <s>
            <Icon name="check" />
          </s>
        </div>
        <div className="d-hero-text">
          <h2>{profile.name}</h2>
          <b>Administrator</b>
          <p>Manage your profile, security and how MediVault keeps you informed.</p>
        </div>
        <button
          type="button"
          className="d-edit"
          onClick={() => openModal({ kind: 'edit-profile' })}
        >
          <Icon name="pen" /> Edit Profile
        </button>
      </section>

      <section className="a-settings">
        <div className="card d-pad">
          <CardHead icon="person" title="Profile" text="Shown in the Admin Dashboard." />
          <div className="a-profile">
            <AdminPhoto size={84} />
            <div>
              <button type="button" className="d-yes" onClick={() => photoInput.current?.click()}>
                <Icon name="cam" /> Change photo
              </button>
              {profile.photo && (
                <button
                  type="button"
                  className="d-plain"
                  onClick={() => {
                    saveProfile({ photo: '' });
                    notify('Profile photo removed.');
                  }}
                >
                  Remove
                </button>
              )}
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
          </div>
          <div className="a-profile-facts">
            {[
              ['person', 'Full Name', profile.name] as const,
              ['mail', 'Email Address', profile.email] as const,
              ['phone', 'Phone Number', profile.phone] as const,
              ['shk', 'Role', 'Administrator'] as const,
            ].map(([icon, label, value]) => (
              <div key={label} className="d-fact">
                <Icon name={icon} />
                <div>
                  <small>{label}</small>
                  <b>{value}</b>
                </div>
              </div>
            ))}
          </div>
        </div>

        <PasswordCard />

        <div className="card d-pad">
          <CardHead icon="bellp" title="Notifications" text="Choose what you are told about." />
          <ul className="a-toggles">{ALERTS.map(toggle)}</ul>
        </div>

        <div className="card d-pad">
          <CardHead icon="pal" title="Appearance" text="Look and feel of your dashboard." />
          <b className="d-label">Theme</b>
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
          <ul className="a-toggles">
            {toggle({ key: 'compactMenu', label: 'Compact menu', text: 'Show icons only' })}
            <li>
              <span>
                <b>Rows per page</b>
                <small>In every table</small>
              </span>
              <div className="a-rows">
                <Dropdown
                  ariaLabel="Rows per page"
                  value={String(preferences.rowsPerPage)}
                  options={ROWS_PER_PAGE.map((size) => ({
                    label: String(size),
                    value: String(size),
                  }))}
                  onChange={(value) => setPreference('rowsPerPage', Number(value))}
                />
              </div>
            </li>
          </ul>
        </div>

        <div className="card d-pad">
          <CardHead icon="shield" title="Security Preferences" text="Protect your session." />
          <ul className="a-toggles">
            {toggle({
              key: 'autoSignOut',
              label: 'Sign out automatically',
              text: `After ${IDLE_MINUTES} minutes without activity`,
            })}
          </ul>
          <div className="d-tiles a-tiles">
            <button type="button" onClick={() => navigate(ADMIN_ROUTES.activity)}>
              <Icon name="hist" /> View Audit Log
            </button>
            <button
              type="button"
              onClick={() =>
                openModal({
                  kind: 'confirm',
                  title: 'Reset preferences?',
                  message:
                    'Notifications, security, menu, table and theme settings go back to their defaults. Your profile and all users stay.',
                  confirmLabel: 'Reset',
                  danger: true,
                  onConfirm: () => {
                    resetPreferences();
                    notify('Preferences were reset.');
                  },
                })
              }
            >
              <Icon name="trash" /> Reset Preferences
            </button>
          </div>
        </div>

        <div className="card d-pad a-column">
          <CardHead icon="out" title="Log Out" text="End your session on this device." />
          <p className="m-text">You return to the sign-in screen. Your settings stay saved.</p>
          <button type="button" className="d-no a-wide" onClick={requestLogout}>
            <Icon name="out" /> Log Out
          </button>
        </div>
      </section>
    </>
  );
}

/** Checks the form like a real change would. The demo password itself is fixed. */
function PasswordCard() {
  const { notify } = useAdmin();
  const empty = { current: '', next: '', confirm: '' };
  const [form, setForm] = useState(empty);
  const [visible, setVisible] = useState(false);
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
    setError(problem ?? '');
    if (problem) return;
    setForm(empty);
    notify('Demo mode: the form is valid, but your sign-in password was not changed.');
  };

  return (
    <form className="card d-pad" onSubmit={submit} noValidate>
      <CardHead icon="lock" title="Change Password" text="Use at least 8 characters." />
      {PASSWORDS.map(({ key, label, autoComplete }) => (
        <label className="d-label" key={key}>
          {label}
          <span className="d-input">
            <Icon name="lock" />
            <input
              type={visible ? 'text' : 'password'}
              autoComplete={autoComplete}
              value={form[key]}
              onChange={(event) => {
                setForm({ ...form, [key]: event.target.value });
                setError('');
              }}
            />
          </span>
        </label>
      ))}
      <div className="d-checks">
        <label>
          <input
            type="checkbox"
            checked={visible}
            onChange={(event) => setVisible(event.target.checked)}
          />
          Show passwords
        </label>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn d-save a-gap">
        Change Password
      </button>
      <p className="a-hint">
        Changing the password needs an account service, which is not connected yet.
      </p>
    </form>
  );
}
