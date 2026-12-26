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
import { INITIAL_CHAT, getBotReply, type ChatMessage } from '../data/mockData';
import * as appointmentService from '../services/clinic/appointments';
import { patientsOf } from '../services/clinic/access';
import { isDoctorListed } from '../services/clinic/accounts';
import { isClinicSaved, useClinic } from '../services/clinic/clinicStore';
import * as people from '../services/clinic/people';
import * as recordService from '../services/clinic/records';
import { declineRecordRequest } from '../services/clinic/requests';
import type {
  FileType,
  HistoryEntry,
  HistoryKind,
  MedicalRecord,
  Notice,
  SharePermission,
} from '../types/clinic';
import type {
  AppointmentView,
  DoctorListing,
  PatientProfile,
  RecordRequestView,
  SharedAccess,
} from '../types/patient';
import { saveFile } from '../utils/fileStore';
import { createId } from '../utils/id';
import { availabilityLabel, closedReason, slotsOn, type OpenSlot } from '../utils/schedule';
import { THEME_KEY, loadTheme } from './persistence';

export type { PatientProfile } from '../types/patient';

export type ModalState =
  | {
      kind: 'upload';
      files?: File[];
      answering?: { requestId: string; selected: string[] };
    }
  | { kind: 'edit-profile' }
  | { kind: 'record'; id: string }
  | { kind: 'edit-record'; id: string }
  | {
      kind: 'share';
      recordId?: string;
      doctorId?: string;
      requestId?: string;
      selected?: string[];
    }
  | { kind: 'decline-request'; id: string }
  | { kind: 'doctor'; id: string }
  | { kind: 'history'; entry: HistoryKind; id?: string }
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

/** A chosen file together with what the patient entered about it. */
export interface UploadDraft {
  file: File;
  title: string;
  category: string;
  recordDate: string;
  description: string;
}

/** The bookable times of a doctor on one day. Says nothing about who took the other ones. */
export interface DayPlan {
  slots: OpenSlot[];
  /** Why nothing can be booked; '' when the doctor works that day. */
  closed: string;
}

interface AppStore {
  records: MedicalRecord[];
  removeRecord: (id: string) => void;
  updateRecord: (id: string, details: recordService.RecordDetails) => string | null;
  filter: string;
  setFilter: (category: string) => void;
  addRecords: (drafts: UploadDraft[]) => Promise<UploadResult>;
  history: HistoryEntry[];
  saveHistoryEntry: (draft: people.HistoryDraft, id?: string) => string | null;
  removeHistoryEntry: (id: string) => void;
  appointments: AppointmentView[];
  /** Sends a request to the doctor. Returns why it was not sent, or null. */
  requestAppointment: (request: {
    doctorId: string;
    date: string;
    time: string;
    reason: string;
  }) => string | null;
  cancelAppointment: (id: string) => string | null;
  planOf: (doctorId: string, date: string) => DayPlan;
  doctors: DoctorListing[];
  /** Doctors who accepted an appointment of this patient; records can be shared with them. */
  myDoctors: DoctorListing[];
  savedDoctorIds: string[];
  toggleSavedDoctor: (id: string) => void;
  shares: SharedAccess[];
  addShare: (
    doctorId: string,
    recordIds: string[],
    permission: SharePermission,
    expiresAt: string,
    requestId?: string,
  ) => recordService.ShareResult;
  /** Doctors asking for records; see requestStatusOf for the status to show. */
  requests: RecordRequestView[];
  declineRequest: (id: string, message: string) => string | null;
  /** Ends a whole share, or the access to one record of it. */
  revokeShare: (id: string, recordId?: string) => void;
  profile: PatientProfile;
  saveProfile: (profile: PatientProfile) => void;
  notifications: Notice[];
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

/** Everything the signed-in patient sees and does. The data itself lives in services/clinic. */
export function AppProvider({ patientId, children }: { patientId: string; children: ReactNode }) {
  const clinic = useClinic();
  const [filter, setFilter] = useState('All Records');
  const [modal, setModal] = useState<ModalState | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [messages, setMessages] = useState(INITIAL_CHAT);
  const [typing, setTyping] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setThemeState] = useState(loadTheme);
  const replyTimer = useRef<number | null>(null);

  const notify = useCallback((text: string) => {
    const id = nextId++;
    setToasts((list) => [...list, { id, text }]);
    window.setTimeout(() => setToasts((list) => list.filter((toast) => toast.id !== id)), 3200);
  }, []);

  useEffect(() => {
    if (!isClinicSaved()) {
      notify('Changes are active for this session but could not be saved in this browser.');
    }
  }, [clinic, notify]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_KEY) setThemeState(event.newValue === 'dark' ? 'dark' : 'light');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  /** Only what belongs to this patient. */
  const own = useMemo(() => {
    const mine = (item: { patientId: string }) => item.patientId === patientId;
    const doctorById = new Map(clinic.doctors.map((doctor) => [doctor.id, doctor]));
    const label = (doctorId: string) => {
      const doctor = doctorById.get(doctorId);
      return {
        doctorName: doctor?.name ?? 'Unknown doctor',
        specialty: doctor?.specialty ?? '',
        hospital: doctor?.hospital ?? '',
      };
    };
    const doctors = clinic.doctors.map<DoctorListing>((doctor) => ({
      ...doctor,
      listed: isDoctorListed(clinic, doctor),
      availability: availabilityLabel(
        doctor.schedule,
        clinic.appointments.filter((item) => item.doctorId === doctor.id),
      ),
    }));
    return {
      records: clinic.records.filter(mine),
      history: clinic.history.filter(mine),
      appointments: clinic.appointments
        .filter((item) => mine(item) && !item.hiddenForPatient)
        .map<AppointmentView>((item) => ({ ...item, ...label(item.doctorId) })),
      shares: clinic.shares
        .filter(mine)
        .map<SharedAccess>((item) => ({ ...item, ...label(item.doctorId) })),
      requests: clinic.requests
        .filter(mine)
        .map<RecordRequestView>((item) => ({ ...item, ...label(item.doctorId) })),
      notifications: clinic.notices.filter((item) => item.userId === patientId),
      doctors,
      myDoctors: doctors.filter((doctor) => patientsOf(clinic, doctor.id).has(patientId)),
    };
  }, [clinic, patientId]);

  const patient = clinic.patients.find((item) => item.id === patientId);
  const profile = useMemo<PatientProfile>(
    () => ({
      fullName: patient?.name ?? '',
      displayName: patient?.displayName ?? '',
      email: patient?.email ?? '',
      phone: patient?.phone ?? '',
      dateOfBirth: patient?.dateOfBirth ?? '',
      gender: patient?.gender ?? '',
      bloodGroup: patient?.bloodGroup ?? '',
      address: patient?.address ?? '',
    }),
    [patient],
  );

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
    async (drafts: UploadDraft[]): Promise<UploadResult> => {
      const errors: string[] = [];
      const valid = drafts.filter(({ file, ...details }) => {
        const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
        const problem = !['pdf', 'jpg', 'jpeg', 'png'].includes(ext)
          ? 'use PDF, JPG, or PNG files.'
          : file.size === 0
            ? 'this file is empty.'
            : file.size > MAX_FILE_SIZE
              ? 'the maximum file size is 10 MB.'
              : recordService.detailsProblem(details);
        if (problem) errors.push(`${file.name}: ${problem}`);
        return !problem;
      });

      const added = valid.map(({ file, title, category, recordDate, description }) => ({
        id: createId('rec'),
        title: title.trim(),
        provider: 'Uploaded by you',
        category,
        recordDate,
        description: description.trim(),
        fileType: fileTypeOf(file),
        fileName: file.name,
        sizeBytes: file.size,
        status: 'Not Processed' as const,
        summary:
          'Uploaded to this browser. No clinical text extraction service is configured, so document contents are not processed.',
        findings: [],
        uploaded: true,
      }));
      const stored = await Promise.all(
        added.map((record, index) => saveFile(record.id, valid[index].file)),
      );
      if (added.length) recordService.addRecords(patientId, added);
      return {
        added: added.length,
        errors,
        temporary: stored.filter((permanent) => !permanent).length,
      };
    },
    [patientId],
  );

  const planOf = useCallback(
    (doctorId: string, date: string): DayPlan => {
      const doctor = clinic.doctors.find((item) => item.id === doctorId);
      if (!doctor || !date) return { slots: [], closed: '' };
      if (closedReason(doctor.schedule, date)) {
        const { message } = doctor.schedule;
        const note = date === doctor.schedule.unavailableOn && message ? ` "${message}"` : '';
        return { slots: [], closed: `${doctor.name} is not available on this date.${note}` };
      }
      const visits = clinic.appointments.filter((item) => item.doctorId === doctorId);
      return { slots: slotsOn(doctor.schedule, visits, date), closed: '' };
    },
    [clinic],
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
    recordService.clearPatientData(patientId);
    setMessages(INITIAL_CHAT);
    setFilter('All Records');
  }, [cancelReply, patientId]);

  const actions = useMemo(
    () => ({
      removeRecord: (id: string) => recordService.removeRecord(patientId, id),
      updateRecord: (id: string, details: recordService.RecordDetails) =>
        recordService.updateRecord(patientId, id, details),
      saveHistoryEntry: (draft: people.HistoryDraft, id?: string) =>
        people.saveHistoryEntry(patientId, draft, id),
      removeHistoryEntry: (id: string) => people.removeHistoryEntry(patientId, id),
      requestAppointment: (request: Parameters<AppStore['requestAppointment']>[0]) =>
        appointmentService.requestAppointment(patientId, request),
      cancelAppointment: (id: string) => appointmentService.cancelByPatient(patientId, id),
      addShare: (
        doctorId: string,
        recordIds: string[],
        permission: SharePermission,
        expiresAt: string,
        requestId?: string,
      ) =>
        recordService.shareRecords(patientId, {
          doctorId,
          recordIds,
          permission,
          expiresAt,
          requestId,
        }),
      declineRequest: (id: string, message: string) => declineRecordRequest(patientId, id, message),
      revokeShare: (id: string, recordId?: string) =>
        recordService.revokeShare(patientId, id, recordId),
      saveProfile: ({ fullName, ...details }: PatientProfile) =>
        people.savePatient(patientId, { ...details, name: fullName }),
      markNotificationRead: (id: string) => people.markNoticesRead(patientId, id),
      markAllNotificationsRead: () => people.markNoticesRead(patientId),
    }),
    [patientId],
  );

  const savedDoctorIds = useMemo(() => patient?.savedDoctorIds ?? [], [patient]);
  const toggleSavedDoctor = useCallback(
    (id: string) =>
      people.savePatient(patientId, {
        savedDoctorIds: savedDoctorIds.includes(id)
          ? savedDoctorIds.filter((item) => item !== id)
          : [...savedDoctorIds, id],
      }),
    [patientId, savedDoctorIds],
  );

  const value = useMemo<AppStore>(
    () => ({
      ...own,
      ...actions,
      filter,
      setFilter,
      addRecords,
      planOf,
      savedDoctorIds,
      toggleSavedDoctor,
      profile,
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
      own,
      actions,
      filter,
      addRecords,
      planOf,
      savedDoctorIds,
      toggleSavedDoctor,
      profile,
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
