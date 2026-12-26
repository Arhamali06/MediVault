import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { adminView, type AdminView } from '../services/clinic/adminView';
import { isClinicSaved, useClinic } from '../services/clinic/clinicStore';
import type { AdminPreferences, AdminProfile, AdminState, AdminUser } from '../types/admin';
import type { User } from '../types/auth';
import type { AdminNotice, AdminTopic, AuditEntry } from '../types/clinic';
import {
  ADMIN_STORAGE_KEY,
  ADMIN_THEME_KEY,
  DEFAULT_ADMIN_PREFERENCES,
  loadAdminState,
  loadAdminTheme,
  parseAdminState,
} from './adminPersistence';

export type AdminModal =
  | { kind: 'user'; id: string }
  | { kind: 'edit-user'; id: string }
  | { kind: 'user-activity'; id: string }
  | { kind: 'review'; id: string }
  | { kind: 'reject'; id: string }
  | { kind: 'document'; id: string; index: number }
  | { kind: 'visit'; id: string }
  | { kind: 'edit-profile' }
  | {
      kind: 'confirm';
      title: string;
      message: string;
      confirmLabel: string;
      danger?: boolean;
      onConfirm: () => void;
    };

interface AdminStore extends AdminState, AdminView {
  users: AdminUser[];
  userById: (id: string) => AdminUser | undefined;
  audit: AuditEntry[];
  /** Without the topics that are switched off in Settings. */
  notices: AdminNotice[];
  saveProfile: (changes: Partial<AdminProfile>) => void;
  setPreference: <K extends keyof AdminPreferences>(key: K, value: AdminPreferences[K]) => void;
  resetPreferences: () => void;
  modal: AdminModal | null;
  openModal: (modal: AdminModal) => void;
  closeModal: () => void;
  toasts: { id: number; text: string }[];
  notify: (text: string) => void;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
}

const AdminContext = createContext<AdminStore | null>(null);
const NOT_SAVED = 'Changes are active for this session but could not be saved in this browser.';
let nextToast = 1;

/** Which preference switches a kind of notification off. */
const TOPIC_PREFERENCE: Record<AdminTopic, keyof AdminPreferences> = {
  verification: 'verificationAlerts',
  user: 'userAlerts',
  security: 'securityAlerts',
  platform: 'platformUpdates',
};

/** What the Admin sees. Changes to accounts and doctors go through services/clinic/admin.ts. */
export function AdminProvider({ user, children }: { user: User; children: ReactNode }) {
  const clinic = useClinic();
  const [state, setState] = useState(() => loadAdminState(user));
  const [modal, setModal] = useState<AdminModal | null>(null);
  const [toasts, setToasts] = useState<AdminStore['toasts']>([]);
  const [theme, setTheme] = useState(loadAdminTheme);
  /** Last JSON written to (or received from) storage, so tabs do not echo changes back and forth. */
  const lastSaved = useRef<string | null>(null);

  const notify = useCallback((text: string) => {
    const id = nextToast++;
    setToasts((list) => [...list, { id, text }]);
    window.setTimeout(() => setToasts((list) => list.filter((toast) => toast.id !== id)), 3200);
  }, []);

  useEffect(() => {
    const json = JSON.stringify(state);
    if (json === lastSaved.current) return;
    lastSaved.current = json;
    try {
      localStorage.setItem(ADMIN_STORAGE_KEY, json);
    } catch (error) {
      console.error('Unable to save MediVault admin settings to local storage.', error);
      notify(NOT_SAVED);
    }
  }, [state, notify]);
  useEffect(() => {
    if (!isClinicSaved()) notify(NOT_SAVED);
  }, [clinic, notify]);

  // Another tab saved something: show it here too, instead of overwriting it with older data.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === ADMIN_THEME_KEY) setTheme(event.newValue === 'dark' ? 'dark' : 'light');
      if (event.key !== ADMIN_STORAGE_KEY || !event.newValue) return;
      const next = parseAdminState(event.newValue, user);
      lastSaved.current = JSON.stringify(next);
      setState(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [user]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(ADMIN_THEME_KEY, theme);
    } catch {
      /* storage blocked: the theme still applies until the page is closed */
    }
  }, [theme]);

  // Must keep the same identity between renders: Modal re-runs its focus handling when it changes.
  const closeModal = useCallback(() => setModal(null), []);

  // Appointments finish while a page is open, so look again every minute.
  const [minute, setMinute] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setMinute((count) => count + 1), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const view = useMemo(() => {
    void minute;
    const seen = adminView(clinic);
    const users: AdminUser[] = [...seen.patients, ...seen.doctors];
    const byId = new Map(users.map((item) => [item.id, item]));
    return { ...seen, users, userById: (id: string) => byId.get(id) };
  }, [clinic, minute]);

  const { preferences } = state;
  const notices = useMemo(
    () => clinic.adminNotices.filter((item) => preferences[TOPIC_PREFERENCE[item.topic]]),
    [clinic, preferences],
  );

  const value = useMemo<AdminStore>(
    () => ({
      ...state,
      ...view,
      audit: clinic.audit,
      notices,
      saveProfile: (changes) =>
        setState((current) => ({ ...current, profile: { ...current.profile, ...changes } })),
      setPreference: (key, next) =>
        setState((current) => ({
          ...current,
          preferences: { ...current.preferences, [key]: next },
        })),
      resetPreferences: () => {
        setState((current) => ({ ...current, preferences: DEFAULT_ADMIN_PREFERENCES }));
        setTheme('light');
      },
      modal,
      openModal: setModal,
      closeModal,
      toasts,
      notify,
      theme,
      setTheme,
    }),
    [state, view, clinic, notices, modal, closeModal, toasts, notify, theme],
  );
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin(): AdminStore {
  const store = useContext(AdminContext);
  if (!store) throw new Error('useAdmin must be used inside <AdminProvider>');
  return store;
}
