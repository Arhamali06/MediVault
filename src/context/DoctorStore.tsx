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
import { answerFor, summarizeUpload, type Reply } from '../data/doctorAssistant';
import { DEFAULT_PREFERENCES } from '../data/clinicSeed';
import {
  authorizedRecords,
  downloadForDoctor,
  downloadableRecords,
  getFileForDoctor,
  patientsOf,
  sharedHistories,
  type SharedHistoryEntry,
} from '../services/clinic/access';
import * as appointmentService from '../services/clinic/appointments';
import { isClinicSaved, updateClinic, useClinic } from '../services/clinic/clinicStore';
import { withNotice } from '../services/clinic/events';
import * as people from '../services/clinic/people';
import * as requestService from '../services/clinic/requests';
import type {
  Activity,
  Availability,
  ClinicDoctor,
  DoctorDetails,
  MedicalRecord,
  Notice,
  NoticeTopic,
  RecordRequest,
  SharePermission,
  VisitType,
} from '../types/clinic';
import type {
  AssistantMessage,
  DoctorPatient,
  DoctorPreferences,
  DoctorState,
  Visit,
} from '../types/doctor';
import { toDateKey } from '../utils/dates';
import { createId } from '../utils/id';
import {
  DOCTOR_THEME_KEY,
  doctorKey,
  loadDoctorState,
  loadDoctorTheme,
  parseDoctorState,
} from './doctorPersistence';

export type DoctorModal =
  | { kind: 'visit'; id: string }
  | { kind: 'book'; patientId?: string; date?: string }
  | { kind: 'reschedule'; id: string }
  | { kind: 'calendar' }
  | { kind: 'patient-form'; id: string }
  | { kind: 'record'; id: string }
  | { kind: 'request-records'; patientId: string; visitId?: string }
  | { kind: 'activity' }
  | { kind: 'tips' }
  | { kind: 'edit-profile' }
  | { kind: 'password'; field: 'current' | 'next' | 'confirm' }
  | {
      kind: 'confirm';
      title: string;
      message: string;
      confirmLabel: string;
      cancelLabel?: string;
      danger?: boolean;
      onConfirm: () => void;
    };

/** A record this doctor may open, with what the patient allows. */
export type SharedRecord = MedicalRecord & { permission: SharePermission };

type StatusChange = 'Rejected' | 'Cancelled' | 'Completed' | 'No-show';

interface DoctorStore extends DoctorState {
  /** The doctor's shared profile, which is also what patients see. */
  profile: ClinicDoctor;
  availability: Availability;
  /** My Patients: people with at least one appointment this doctor accepted. */
  patients: DoctorPatient[];
  /** Only records that are shared with this doctor right now. */
  records: SharedRecord[];
  /** Medical history by patient id, only while the patient shares it with this doctor. */
  histories: Map<string, SharedHistoryEntry[]>;
  visits: Visit[];
  /** Records this doctor asked patients for; see requestStatusOf for the status to show. */
  requests: RecordRequest[];
  askForRecords: (draft: requestService.RequestDraft) => string | null;
  cancelRecordRequest: (id: string) => string | null;
  activity: Activity[];
  notifications: Notice[];
  /** Also finds people who only asked for an appointment (without contact details or notes). */
  patientById: (id: string) => DoctorPatient | undefined;
  approveVisit: (id: string) => string | null;
  setVisitStatus: (id: string, status: StatusChange) => string | null;
  bookVisit: (booking: {
    patientId: string;
    date: string;
    time: string;
    type: VisitType;
    reason: string;
  }) => string | null;
  rescheduleVisit: (id: string, date: string, time: string) => string | null;
  saveNote: (
    patientId: string,
    changes: Partial<Pick<DoctorPatient, 'status' | 'conditions'>>,
  ) => string | null;
  /** Both check the patient's permission again at the moment they are used. */
  loadFile: (recordId: string) => Promise<File | null>;
  downloadRecord: (record: MedicalRecord) => Promise<void>;
  getDownloadable: () => MedicalRecord[];
  saveAvailability: (availability: Availability) => void;
  saveProfile: (changes: Partial<DoctorDetails>) => void;
  setPreference: (key: keyof DoctorPreferences, value: boolean) => void;
  clearPreferences: () => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  typing: boolean;
  /** Returns false (and sends nothing) while a reply is pending or there is nothing to send. */
  ask: (text: string, fileName?: string) => boolean;
  clearChat: () => void;
  modal: DoctorModal | null;
  openModal: (modal: DoctorModal) => void;
  closeModal: () => void;
  toasts: { id: number; text: string }[];
  notify: (text: string) => void;
  collapsed: boolean;
  toggleCollapsed: () => void;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
}

const DoctorContext = createContext<DoctorStore | null>(null);
const REPLY_DELAY_MS = 900;
let nextToast = 1;

/** Which preference switches a kind of notification off. */
const TOPIC_PREFERENCE: Record<NoticeTopic, keyof DoctorPreferences> = {
  appointment: 'appointmentReminders',
  record: 'recordAlerts',
  assistant: 'assistantNotifications',
};

const message = (from: AssistantMessage['from'], reply: Reply): AssistantMessage => ({
  id: createId('msg'),
  from,
  at: new Date().toISOString(),
  ...reply,
});

/** Everything the signed-in doctor sees and does. The data itself lives in services/clinic. */
export function DoctorProvider({ doctorId, children }: { doctorId: string; children: ReactNode }) {
  const clinic = useClinic();
  const storageKey = doctorKey(doctorId);
  const [state, setState] = useState(() => loadDoctorState(doctorId));
  const [modal, setModal] = useState<DoctorModal | null>(null);
  const [toasts, setToasts] = useState<DoctorStore['toasts']>([]);
  const [typing, setTyping] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState(loadDoctorTheme);
  /** Last JSON written to (or received from) storage, so tabs do not echo changes back and forth. */
  const lastSaved = useRef<string | null>(null);
  const replyTimer = useRef<number | null>(null);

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
      localStorage.setItem(storageKey, json);
    } catch (error) {
      console.error('Unable to save MediVault doctor data to local storage.', error);
      notify('Changes are active for this session but could not be saved in this browser.');
    }
  }, [state, storageKey, notify]);
  useEffect(() => {
    if (!isClinicSaved()) {
      notify('Changes are active for this session but could not be saved in this browser.');
    }
  }, [clinic, notify]);

  // Another tab saved something: show it here too, instead of overwriting it with older data.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === DOCTOR_THEME_KEY) setTheme(event.newValue === 'dark' ? 'dark' : 'light');
      if (event.key !== storageKey || !event.newValue) return;
      const next = parseDoctorState(event.newValue);
      lastSaved.current = JSON.stringify(next);
      setState(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [storageKey]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(DOCTOR_THEME_KEY, theme);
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

  // Appointments finish and permissions expire while a page is open, so look again every minute.
  const [minute, setMinute] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setMinute((count) => count + 1), 60000);
    return () => window.clearInterval(timer);
  }, []);

  /** Only what this doctor may see. Pages get nothing else, so they cannot show it by mistake. */
  const own = useMemo(() => {
    void minute;
    const since = patientsOf(clinic, doctorId);
    const visits = clinic.appointments.filter((visit) => visit.doctorId === doctorId);
    const notes = new Map(
      clinic.careNotes
        .filter((note) => note.doctorId === doctorId)
        .map((note) => [note.patientId, note]),
    );
    const known = new Map<string, DoctorPatient>();
    const asking = new Set(visits.map((visit) => visit.patientId));
    clinic.patients.forEach((person) => {
      const { id, pid, name, gender, dateOfBirth, photo } = person;
      const base = { id, pid, name, gender, dateOfBirth, ...(photo && { photo }) };
      const accepted = since.get(id);
      if (accepted) {
        const note = notes.get(id);
        known.set(id, {
          ...base,
          phone: person.phone,
          email: person.email,
          address: person.address,
          status: note?.status ?? 'Active',
          conditions: note?.conditions ?? [],
          summary: note?.summary ?? '',
          since: toDateKey(new Date(accepted)),
        });
      } else if (asking.has(id)) {
        known.set(id, {
          ...base,
          phone: '',
          email: '',
          address: '',
          status: 'Active',
          conditions: [],
          summary: '',
          since: '',
        });
      }
    });
    return {
      visits,
      patients: [...known.values()].filter((patient) => patient.since),
      patientById: (id: string) => known.get(id),
      records: authorizedRecords(clinic, doctorId).map<SharedRecord>(({ record, share }) => ({
        ...record,
        permission: share.permission,
      })),
      histories: sharedHistories(clinic, doctorId),
      requests: clinic.requests.filter((item) => item.doctorId === doctorId),
      activity: clinic.activity.filter((item) => item.doctorId === doctorId),
    };
  }, [clinic, doctorId, minute]);

  const { preferences } = state;
  const notifications = useMemo(
    () =>
      clinic.notices.filter(
        (item) => item.userId === doctorId && preferences[TOPIC_PREFERENCE[item.topic]] !== false,
      ),
    [clinic, doctorId, preferences],
  );
  const profile = clinic.doctors.find((doctor) => doctor.id === doctorId)!;

  const actions = useMemo(
    () => ({
      approveVisit: (id: string) => appointmentService.acceptAppointment(doctorId, id),
      setVisitStatus: (id: string, status: StatusChange) =>
        appointmentService.setAppointmentStatus(doctorId, id, status),
      bookVisit: (booking: Parameters<DoctorStore['bookVisit']>[0]) =>
        appointmentService.bookForPatient(doctorId, booking),
      rescheduleVisit: (id: string, date: string, time: string) =>
        appointmentService.rescheduleAppointment(doctorId, id, date, time),
      askForRecords: (draft: requestService.RequestDraft) =>
        requestService.askForRecords(doctorId, draft),
      cancelRecordRequest: (id: string) => requestService.cancelRecordRequest(doctorId, id),
      saveNote: (...[patientId, changes]: Parameters<DoctorStore['saveNote']>) =>
        people.saveCareNote(doctorId, patientId, changes),
      loadFile: (recordId: string) => getFileForDoctor(doctorId, recordId),
      getDownloadable: () => downloadableRecords(doctorId),
      saveAvailability: (schedule: Availability) => people.saveSchedule(doctorId, schedule),
      saveProfile: (changes: Partial<DoctorDetails>) => people.saveDoctorDetails(doctorId, changes),
      markNotificationRead: (id: string) => people.markNoticesRead(doctorId, id),
      markAllNotificationsRead: () => people.markNoticesRead(doctorId),
    }),
    [doctorId],
  );

  const { patientById } = own;
  const downloadRecord = useCallback(
    async (record: MedicalRecord) => {
      const name = patientById(record.patientId)?.name ?? '';
      notify((await downloadForDoctor(doctorId, record.id, name)) ?? 'Record downloaded.');
    },
    [doctorId, notify, patientById],
  );

  const ask = useCallback(
    (text: string, fileName?: string): boolean => {
      const clean = text.trim();
      if ((!clean && !fileName) || replyTimer.current !== null) return false;
      const previous = [...state.messages].reverse().find((item) => item.from === 'assistant');
      const answer = fileName ? summarizeUpload(fileName) : answerFor(clean, previous);
      const question = message('doctor', { text: clean || 'Summarize this report', fileName });
      setState((current) => ({ ...current, messages: [...current.messages, question] }));
      setTyping(true);
      replyTimer.current = window.setTimeout(() => {
        replyTimer.current = null;
        setTyping(false);
        setState((current) => ({
          ...current,
          messages: [...current.messages, message('assistant', answer)],
        }));
        if (fileName) {
          updateClinic((data) =>
            withNotice(data, doctorId, 'assistant', `The summary of "${fileName}" is ready.`),
          );
        }
      }, REPLY_DELAY_MS);
      return true;
    },
    [doctorId, state.messages],
  );

  const value = useMemo<DoctorStore>(
    () => ({
      ...state,
      ...own,
      ...actions,
      profile,
      availability: profile.schedule,
      notifications,
      downloadRecord,
      ask,
      setPreference: (key, on) =>
        setState((current) => ({
          ...current,
          preferences: { ...current.preferences, [key]: on },
        })),
      clearPreferences: () => {
        setState((current) => ({ ...current, preferences: DEFAULT_PREFERENCES }));
        setTheme('light');
      },
      typing,
      clearChat: () => {
        cancelReply();
        setState((current) => ({ ...current, messages: [] }));
      },
      modal,
      openModal: setModal,
      closeModal,
      toasts,
      notify,
      collapsed,
      toggleCollapsed: () => setCollapsed((current) => !current),
      theme,
      setTheme,
    }),
    [
      state,
      own,
      actions,
      profile,
      notifications,
      downloadRecord,
      ask,
      typing,
      cancelReply,
      modal,
      closeModal,
      toasts,
      notify,
      collapsed,
      theme,
    ],
  );
  return <DoctorContext.Provider value={value}>{children}</DoctorContext.Provider>;
}

export function useDoctor(): DoctorStore {
  const store = useContext(DoctorContext);
  if (!store) throw new Error('useDoctor must be used inside <DoctorProvider>');
  return store;
}
