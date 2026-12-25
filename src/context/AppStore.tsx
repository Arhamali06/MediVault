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
import {
  DOCTORS,
  INITIAL_CHAT,
  getBotReply,
  type ChatMessage,
  type Doctor,
  type FileType,
  type MedicalRecord,
} from '../data/mockData';
import type { Appointment, Notification, PatientProfile, SharedAccess } from '../types/patient';
import { earliestBookingDate, isPastSlot, isShareActive } from '../utils/careStatus';
import { formatRecordDate, todayKey } from '../utils/dates';
import { clearFiles, deleteFile, saveFile } from '../utils/fileStore';
import { createId } from '../utils/id';
import { STORAGE_KEY, THEME_KEY, loadState, loadTheme, parseState } from './persistence';

export type { PatientProfile } from '../types/patient';

export type ModalState =
  | { kind: 'upload'; files?: File[] }
  | { kind: 'edit-profile' }
  | { kind: 'record'; id: string }
  | { kind: 'edit-record'; id: string }
  | { kind: 'share'; recordId?: string }
  | { kind: 'doctor'; id: string }
  | {
      kind: 'confirm';
      title: string;
      message: string;
      confirmLabel: string;
      /** Label of the button that closes the dialog without acting. Defaults to "Cancel". */
      cancelLabel?: string;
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
  /** Files that could not be stored permanently and will be gone after a refresh. */
  temporary: number;
}

/** `error` is set when nothing was shared; `updated` when an identical active share was changed. */
interface ShareResult {
  error: string | null;
  updated: boolean;
}

export type RecordChanges = Pick<MedicalRecord, 'title' | 'provider' | 'date' | 'category'>;

interface AppStore {
  records: MedicalRecord[];
  removeRecord: (id: string) => void;
  updateRecord: (id: string, changes: RecordChanges) => void;
  filter: string;
  setFilter: (category: string) => void;
  addRecords: (files: File[], category: string) => Promise<UploadResult>;
  appointments: Appointment[];
  bookAppointment: (doctorId: string, date: string, time: string) => string | null;
  cancelAppointment: (id: string) => void;
  doctors: Doctor[];
  savedDoctorIds: string[];
  toggleSavedDoctor: (id: string) => void;
  shares: SharedAccess[];
  addShare: (
    doctorId: string,
    recordIds: string[],
    permission: SharedAccess['permission'],
    expiresAt: string,
  ) => ShareResult;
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
  /** Returns false (and sends nothing) while a reply is pending or the text is blank. */
  sendMessage: (text: string) => boolean;
  collapsed: boolean;
  toggleCollapsed: () => void;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  clearAllData: () => void;
}

const AppContext = createContext<AppStore | null>(null);
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function fileTypeOf(file: File): FileType {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'jpg' || ext === 'jpeg') return 'JPG';
  if (ext === 'png') return 'PNG';
  return 'PDF';
}

/** Ids for toasts and chat messages, which are never saved. Saved items use createId(). */
let nextId = 100;

export function AppProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(loadState);
  const [records, setRecords] = useState(initial.records);
  const [appointments, setAppointments] = useState(initial.appointments);
  const [shares, setShares] = useState(initial.shares);
  const [profile, setProfile] = useState(initial.profile);
  const [notifications, setNotifications] = useState(initial.notifications);
  const [savedDoctorIds, setSavedDoctorIds] = useState(initial.savedDoctorIds);
  const [filter, setFilter] = useState('All Records');
  const [modal, setModal] = useState<ModalState | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [messages, setMessages] = useState(INITIAL_CHAT);
  const [typing, setTyping] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setThemeState] = useState(loadTheme);
  /** Last JSON written to (or received from) storage, so tabs do not echo changes back and forth. */
  const lastSaved = useRef<string | null>(null);
  const replyTimer = useRef<number | null>(null);

  const notify = useCallback((text: string) => {
    const id = nextId++;
    setToasts((list) => [...list, { id, text }]);
    window.setTimeout(() => setToasts((list) => list.filter((toast) => toast.id !== id)), 3200);
  }, []);

  const addNotification = useCallback((text: string) => {
    setNotifications((list) => [
      { id: createId('notification'), text, createdAt: new Date().toISOString(), read: false },
      ...list,
    ]);
  }, []);

  useEffect(() => {
    const json = JSON.stringify({
      records,
      appointments,
      shares,
      profile,
      notifications,
      savedDoctorIds,
    });
    if (json === lastSaved.current) return;
    lastSaved.current = json;
    try {
      localStorage.setItem(STORAGE_KEY, json);
    } catch (error) {
      console.error('Unable to save MediVault data to local storage.', error);
      notify('Changes are active for this session but could not be saved in this browser.');
    }
  }, [records, appointments, shares, profile, notifications, savedDoctorIds, notify]);

  // Another tab saved something: show it here too, instead of overwriting it with older data.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_KEY) setThemeState(event.newValue === 'dark' ? 'dark' : 'light');
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      const next = parseState(event.newValue);
      lastSaved.current = JSON.stringify(next);
      setRecords(next.records);
      setAppointments(next.appointments);
      setShares(next.shares);
      setProfile(next.profile);
      setNotifications(next.notifications);
      setSavedDoctorIds(next.savedDoctorIds);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* storage blocked: the theme still applies until the page is closed */
    }
  }, [theme]);

  const cancelReply = useCallback(() => {
    if (replyTimer.current !== null) window.clearTimeout(replyTimer.current);
    replyTimer.current = null;
    setTyping(false);
  }, []);

  useEffect(() => cancelReply, [cancelReply]);

  // Must keep the same identity between renders: Modal re-runs its focus handling when it changes.
  const closeModal = useCallback(() => setModal(null), []);

  const addRecords = useCallback(
    async (files: File[], category: string): Promise<UploadResult> => {
      const errors: string[] = [];
      const valid = files.filter((file) => {
        const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
        if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
          errors.push(`${file.name}: use PDF, JPG, or PNG files.`);
          return false;
        }
        if (file.size === 0) {
          errors.push(`${file.name}: this file is empty.`);
          return false;
        }
        if (file.size > MAX_FILE_SIZE) {
          errors.push(`${file.name}: the maximum file size is 10 MB.`);
          return false;
        }
        return true;
      });

      const added = valid.map<MedicalRecord>((file) => ({
        id: createId('rec'),
        title: file.name.replace(/\.[^.]+$/, ''),
        provider: 'Uploaded by you',
        date: formatRecordDate(new Date()),
        category,
        fileType: fileTypeOf(file),
        status: 'Not Processed',
        summary:
          'Uploaded to this browser. No clinical text extraction service is configured, so document contents are not processed.',
        findings: [],
        uploaded: true,
      }));
      const stored = await Promise.all(
        added.map((record, index) => saveFile(record.id, valid[index])),
      );
      if (added.length) {
        setRecords((list) => [...added, ...list]);
        addNotification(`${added.length} medical record${added.length === 1 ? '' : 's'} uploaded.`);
      }
      return {
        added: added.length,
        errors,
        temporary: stored.filter((permanent) => !permanent).length,
      };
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
      if (record?.uploaded) void deleteFile(id);
      if (record) addNotification(`Medical record "${record.title}" was deleted.`);
    },
    [records, addNotification],
  );

  const updateRecord = useCallback((id: string, changes: RecordChanges) => {
    setRecords((list) => list.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }, []);

  const toggleSavedDoctor = useCallback((id: string) => {
    setSavedDoctorIds((list) =>
      list.includes(id) ? list.filter((item) => item !== id) : [...list, id],
    );
  }, []);

  const bookAppointment = useCallback(
    (doctorId: string, date: string, time: string): string | null => {
      const doctor = DOCTORS.find((item) => item.id === doctorId);
      if (!doctor || !date || !time || date < todayKey()) {
        return 'Choose a doctor, a future date, and an available time.';
      }
      if (isPastSlot(date, time)) return 'That time has already passed. Choose a later slot.';
      if (date < earliestBookingDate(doctor.availability)) {
        return `${doctor.name} is not available on that date. Choose a later date.`;
      }
      const conflict = appointments.find(
        (item) => item.status === 'Confirmed' && item.date === date && item.time === time,
      );
      if (conflict) {
        return conflict.doctorId === doctorId
          ? 'That doctor already has an appointment at this time. Choose another slot.'
          : `You already have an appointment with ${conflict.doctorName} at this time. Choose another slot.`;
      }
      const appointment: Appointment = {
        id: createId('appointment'),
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
    ): ShareResult => {
      const doctor = DOCTORS.find((item) => item.id === doctorId);
      const available = recordIds.filter((id) => records.some((record) => record.id === id));
      if (!doctor) return { error: 'Choose a doctor.', updated: false };
      if (!available.length) return { error: 'Select at least one record.', updated: false };
      if (!expiresAt || expiresAt <= todayKey()) {
        return { error: 'Choose an expiry date after today.', updated: false };
      }
      const existing = shares.find(
        (item) =>
          isShareActive(item) &&
          item.doctorId === doctorId &&
          item.recordIds.length === available.length &&
          available.every((id) => item.recordIds.includes(id)),
      );
      if (existing) {
        setShares((list) =>
          list.map((item) => (item.id === existing.id ? { ...item, permission, expiresAt } : item)),
        );
        addNotification(`Sharing settings for ${doctor.name} were updated.`);
        return { error: null, updated: true };
      }
      const share: SharedAccess = {
        id: createId('share'),
        doctorId,
        doctorName: doctor.name,
        specialty: doctor.specialty,
        hospital: doctor.hospital,
        recordIds: available,
        permission,
        expiresAt,
        createdAt: todayKey(),
        status: 'Active',
      };
      setShares((list) => [share, ...list]);
      addNotification(`Medical records shared with ${doctor.name}.`);
      return { error: null, updated: false };
    },
    [records, shares, addNotification],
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

  const sendMessage = useCallback((text: string): boolean => {
    const clean = text.trim();
    if (!clean || replyTimer.current !== null) return false;
    setMessages((list) => [...list, { id: nextId++, from: 'user', text: clean }]);
    setTyping(true);
    replyTimer.current = window.setTimeout(() => {
      replyTimer.current = null;
      setMessages((list) => [...list, { id: nextId++, from: 'bot', text: getBotReply(clean) }]);
      setTyping(false);
    }, 500);
    return true;
  }, []);

  const clearAllData = useCallback(() => {
    cancelReply();
    void clearFiles();
    setRecords([]);
    setAppointments([]);
    setShares([]);
    setNotifications([]);
    setMessages(INITIAL_CHAT);
    setFilter('All Records');
  }, [cancelReply]);

  const value = useMemo<AppStore>(
    () => ({
      records,
      removeRecord,
      updateRecord,
      filter,
      setFilter,
      addRecords,
      appointments,
      bookAppointment,
      cancelAppointment,
      doctors: DOCTORS,
      savedDoctorIds,
      toggleSavedDoctor,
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
      closeModal,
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
      updateRecord,
      savedDoctorIds,
      toggleSavedDoctor,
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
      closeModal,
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
