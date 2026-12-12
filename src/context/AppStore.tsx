import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DOCTORS,
  INITIAL_CHAT,
  INITIAL_RECORDS,
  getBotReply,
  type ChatMessage,
  type Doctor,
  type FileType,
  type MedicalRecord,
} from '../data/mockData';

export type AppointmentStatus = 'Confirmed' | 'Cancelled';

export interface Appointment {
  id: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  date: string;
  time: string;
  fee: number | null;
  status: AppointmentStatus;
}

export interface SharedAccess {
  id: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  recordIds: string[];
  permission: 'View Only' | 'View and Download';
  expiresAt: string;
  createdAt: string;
  status: 'Active' | 'Revoked';
}

export interface Notification {
  id: string;
  text: string;
  createdAt: string;
  read: boolean;
}

export interface PatientProfile {
  fullName: string;
  displayName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  address: string;
}

interface PersistedState {
  records: Omit<MedicalRecord, 'file'>[];
  appointments: Appointment[];
  shares: SharedAccess[];
  profile: PatientProfile;
  notifications: Notification[];
}

export type ModalState =
  | { kind: 'upload'; files?: File[] }
  | { kind: 'edit-profile' }
  | { kind: 'record'; id: string }
  | { kind: 'share'; recordId?: string }
  | { kind: 'doctor'; id: string }
  | {
      kind: 'confirm';
      title: string;
      message: string;
      confirmLabel: string;
      danger?: boolean;
      onConfirm: () => void;
    };

interface Toast {
  id: number;
  text: string;
}

interface UploadResult {
  added: number;
  errors: string[];
}

interface AppStore {
  records: MedicalRecord[];
  removeRecord: (id: string) => void;
  filter: string;
  setFilter: (category: string) => void;
  addRecords: (files: File[], category: string) => UploadResult;
  appointments: Appointment[];
  bookAppointment: (doctorId: string, date: string, time: string) => string | null;
  cancelAppointment: (id: string) => void;
  doctors: Doctor[];
  shares: SharedAccess[];
  addShare: (
    doctorId: string,
    recordIds: string[],
    permission: SharedAccess['permission'],
    expiresAt: string,
  ) => string | null;
  revokeShare: (id: string) => void;
  profile: PatientProfile;
  saveProfile: (profile: PatientProfile) => void;
  notifications: Notification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  modal: ModalState | null;
  openModal: (modal: ModalState) => void;
  closeModal: () => void;
  toasts: Toast[];
  notify: (text: string) => void;
  messages: ChatMessage[];
  typing: boolean;
  sendMessage: (text: string) => void;
  collapsed: boolean;
  toggleCollapsed: () => void;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  clearAllData: () => void;
}

const AppContext = createContext<AppStore | null>(null);
const STORAGE_KEY = 'medivault-state';
const LEGACY_STORAGE_KEY = 'medivault-demo-state';
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const DEFAULT_PROFILE: PatientProfile = {
  fullName: 'Arham Ali',
  displayName: '',
  email: 'arham@example.com',
  phone: '+92 300 0000000',
  dateOfBirth: '2000-03-14',
  gender: 'Male',
  bloodGroup: 'B+',
  address: 'Gujrat, Punjab, Pakistan',
};

const dateOnly = (date: Date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

function readPersistedState(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const state = parsed as Partial<PersistedState>;
    return {
      records: Array.isArray(state.records)
        ? state.records.map((record) =>
            record.category === 'Radiology' ? { ...record, category: 'Reports' } : record,
          )
        : undefined,
      appointments: Array.isArray(state.appointments) ? state.appointments : undefined,
      shares: Array.isArray(state.shares) ? state.shares : undefined,
      profile: state.profile && typeof state.profile === 'object' ? state.profile : undefined,
      notifications: Array.isArray(state.notifications) ? state.notifications : undefined,
    };
  } catch (error) {
    console.error('Unable to load saved MediVault data from local storage.', error);
    return {};
  }
}

function fileTypeOf(file: File): FileType {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'jpg' || ext === 'jpeg') return 'JPG';
  if (ext === 'png') return 'PNG';
  return 'PDF';
}

const DOCTOR_SEED = (id: string) => {
  const doctor = DOCTORS.find((item) => item.id === id)!;
  return {
    doctorId: doctor.id,
    doctorName: doctor.name,
    specialty: doctor.specialty,
    hospital: doctor.hospital,
  };
};

const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-1',
    ...DOCTOR_SEED('doc-2'),
    date: '2026-12-18',
    time: '11:30 AM',
    fee: 3000,
    status: 'Confirmed',
  },
  {
    id: 'apt-2',
    ...DOCTOR_SEED('doc-1'),
    date: '2026-12-22',
    time: '04:00 PM',
    fee: 2000,
    status: 'Confirmed',
  },
  {
    id: 'apt-3',
    ...DOCTOR_SEED('doc-2'),
    date: '2026-11-12',
    time: '10:00 AM',
    fee: 3000,
    status: 'Confirmed',
  },
  {
    id: 'apt-4',
    ...DOCTOR_SEED('doc-4'),
    date: '2026-12-13',
    time: '10:00 AM',
    fee: 2500,
    status: 'Cancelled',
  },
];

const INITIAL_SHARES: SharedAccess[] = [
  {
    id: 'share-1',
    ...DOCTOR_SEED('doc-1'),
    recordIds: ['rec-1', 'rec-2'],
    permission: 'View Only',
    expiresAt: '2027-01-10',
    createdAt: '2026-12-10',
    status: 'Active',
  },
  {
    id: 'share-2',
    ...DOCTOR_SEED('doc-2'),
    recordIds: ['rec-1'],
    permission: 'View and Download',
    expiresAt: '2027-02-05',
    createdAt: '2026-12-05',
    status: 'Active',
  },
  {
    id: 'share-3',
    ...DOCTOR_SEED('doc-4'),
    recordIds: ['rec-3'],
    permission: 'View Only',
    expiresAt: '2027-01-01',
    createdAt: '2026-12-01',
    status: 'Active',
  },
];

let nextId = 100;

export function AppProvider({ children }: { children: ReactNode }) {
  const [persisted] = useState(readPersistedState);
  const [records, setRecords] = useState<MedicalRecord[]>(() =>
    persisted.records
      ? persisted.records.map((record) => ({
          ...record,
          category: record.category === 'Discharge' ? 'Discharge Summaries' : record.category,
        }))
      : INITIAL_RECORDS,
  );
  const [appointments, setAppointments] = useState<Appointment[]>(
    persisted.appointments ?? INITIAL_APPOINTMENTS,
  );
  const [shares, setShares] = useState<SharedAccess[]>(persisted.shares ?? INITIAL_SHARES);
  const [profile, setProfile] = useState<PatientProfile>(() => ({
    ...DEFAULT_PROFILE,
    ...persisted.profile,
  }));
  const [notifications, setNotifications] = useState<Notification[]>(persisted.notifications ?? []);
  const [filter, setFilter] = useState('All Records');
  const [modal, setModal] = useState<ModalState | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [messages, setMessages] = useState(INITIAL_CHAT);
  const [typing, setTyping] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setThemeState] = useState<'light' | 'dark'>(() =>
    localStorage.getItem('medivault-theme') === 'dark' ? 'dark' : 'light',
  );

  const notify = useCallback((text: string) => {
    const id = nextId++;
    setToasts((list) => [...list, { id, text }]);
    window.setTimeout(() => setToasts((list) => list.filter((toast) => toast.id !== id)), 3200);
  }, []);

  const addNotification = useCallback((text: string) => {
    setNotifications((list) => [
      { id: `notification-${nextId++}`, text, createdAt: new Date().toISOString(), read: false },
      ...list,
    ]);
  }, []);

  useEffect(() => {
    const saved: PersistedState = {
      records: records.map(({ file: _file, ...record }) => record),
      appointments,
      shares,
      profile,
      notifications,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (error) {
      console.error('Unable to save MediVault data to local storage.', error);
      notify('Changes are active for this session but could not be saved in this browser.');
    }
  }, [records, appointments, shares, profile, notifications, notify]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('medivault-theme', theme);
  }, [theme]);

  const addRecords = useCallback(
    (files: File[], category: string): UploadResult => {
      const errors: string[] = [];
      const valid = files.filter((file) => {
        const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
        if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
          errors.push(`${file.name}: use PDF, JPG, or PNG files.`);
          return false;
        }
        if (file.size > MAX_FILE_SIZE) {
          errors.push(`${file.name}: the maximum file size is 10 MB.`);
          return false;
        }
        return true;
      });

      const added = valid.map<MedicalRecord>((file) => ({
        id: `rec-${nextId++}`,
        title: file.name.replace(/\.[^.]+$/, ''),
        provider: 'Uploaded by you',
        date: new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        category,
        fileType: fileTypeOf(file),
        status: 'Not Processed',
        summary:
          'Uploaded to this browser. No clinical text extraction service is configured, so document contents are not processed.',
        findings: [],
        file,
      }));
      if (added.length) {
        setRecords((list) => [...added, ...list]);
        addNotification(`${added.length} medical record${added.length === 1 ? '' : 's'} uploaded.`);
      }
      return { added: added.length, errors };
    },
    [addNotification],
  );

  const removeRecord = useCallback(
    (id: string) => {
      const record = records.find((item) => item.id === id);
      setRecords((list) => list.filter((item) => item.id !== id));
      setShares((list) =>
        list
          .map((share) => ({
            ...share,
            recordIds: share.recordIds.filter((recordId) => recordId !== id),
          }))
          .filter((share) => share.recordIds.length > 0),
      );
      if (record) addNotification(`Medical record "${record.title}" was deleted.`);
    },
    [records, addNotification],
  );

  const bookAppointment = useCallback(
    (doctorId: string, date: string, time: string): string | null => {
      const doctor = DOCTORS.find((item) => item.id === doctorId);
      if (!doctor || !date || !time || date < dateOnly(new Date())) {
        return 'Choose a doctor, a future date, and an available time.';
      }
      const slotTaken = appointments.some(
        (item) =>
          item.status === 'Confirmed' &&
          item.doctorId === doctorId &&
          item.date === date &&
          item.time === time,
      );
      if (slotTaken)
        return 'That doctor already has an appointment at this time. Choose another slot.';
      const appointment: Appointment = {
        id: `appointment-${nextId++}`,
        doctorId,
        doctorName: doctor.name,
        specialty: doctor.specialty,
        hospital: doctor.hospital,
        date,
        time,
        fee: doctor.fee,
        status: 'Confirmed',
      };
      setAppointments((list) => [appointment, ...list]);
      addNotification(`Appointment confirmed with ${doctor.name} for ${date} at ${time}.`);
      return null;
    },
    [appointments, addNotification],
  );

  const cancelAppointment = useCallback(
    (id: string) => {
      const appointment = appointments.find((item) => item.id === id);
      if (!appointment || appointment.status !== 'Confirmed') return;
      setAppointments((list) =>
        list.map((item) => (item.id === id ? { ...item, status: 'Cancelled' } : item)),
      );
      addNotification(`Appointment with ${appointment.doctorName} was cancelled.`);
    },
    [appointments, addNotification],
  );

  const addShare = useCallback(
    (
      doctorId: string,
      recordIds: string[],
      permission: SharedAccess['permission'],
      expiresAt: string,
    ): string | null => {
      const doctor = DOCTORS.find((item) => item.id === doctorId);
      if (!doctor || !recordIds.length || !expiresAt || expiresAt <= dateOnly(new Date())) {
        return 'Choose a doctor, at least one record, and a future expiry date.';
      }
      const share: SharedAccess = {
        id: `share-${nextId++}`,
        doctorId,
        doctorName: doctor.name,
        specialty: doctor.specialty,
        hospital: doctor.hospital,
        recordIds: recordIds.filter((id) => records.some((record) => record.id === id)),
        permission,
        expiresAt,
        createdAt: dateOnly(new Date()),
        status: 'Active',
      };
      if (!share.recordIds.length) return 'Select at least one available record.';
      setShares((list) => [share, ...list]);
      addNotification(`Medical records shared with ${doctor.name}.`);
      return null;
    },
    [records, addNotification],
  );

  const revokeShare = useCallback(
    (id: string) => {
      const share = shares.find((item) => item.id === id);
      setShares((list) =>
        list.map((item) => (item.id === id ? { ...item, status: 'Revoked' } : item)),
      );
      if (share) addNotification(`Access for ${share.doctorName} was revoked.`);
    },
    [shares, addNotification],
  );

  const sendMessage = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean || typing) return;
      setMessages((list) => [...list, { id: nextId++, from: 'user', text: clean }]);
      setTyping(true);
      window.setTimeout(() => {
        setMessages((list) => [...list, { id: nextId++, from: 'bot', text: getBotReply(clean) }]);
        setTyping(false);
      }, 500);
    },
    [typing],
  );

  const clearAllData = useCallback(() => {
    setRecords([]);
    setAppointments([]);
    setShares([]);
    setNotifications([]);
    setMessages(INITIAL_CHAT);
    setFilter('All Records');
  }, []);

  const value = useMemo<AppStore>(
    () => ({
      records,
      removeRecord,
      filter,
      setFilter,
      addRecords,
      appointments,
      bookAppointment,
      cancelAppointment,
      doctors: DOCTORS,
      shares,
      addShare,
      revokeShare,
      profile,
      saveProfile: setProfile,
      notifications,
      markNotificationRead: (id) =>
        setNotifications((list) =>
          list.map((item) => (item.id === id ? { ...item, read: true } : item)),
        ),
      markAllNotificationsRead: () =>
        setNotifications((list) => list.map((item) => ({ ...item, read: true }))),
      modal,
      openModal: setModal,
      closeModal: () => setModal(null),
      toasts,
      notify,
      messages,
      typing,
      sendMessage,
      collapsed,
      toggleCollapsed: () => setCollapsed((current) => !current),
      theme,
      setTheme: setThemeState,
      clearAllData,
    }),
    [
      records,
      removeRecord,
      filter,
      addRecords,
      appointments,
      bookAppointment,
      cancelAppointment,
      shares,
      addShare,
      revokeShare,
      profile,
      notifications,
      modal,
      toasts,
      notify,
      messages,
      typing,
      sendMessage,
      collapsed,
      theme,
      clearAllData,
    ],
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppStore {
  const store = useContext(AppContext);
  if (!store) throw new Error('useApp must be used inside <AppProvider>');
  return store;
}
