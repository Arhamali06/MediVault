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
import { answerFor, summarizeRecord, summarizeUpload, type Reply } from '../data/doctorAssistant';
import { DEFAULT_PREFERENCES } from '../data/doctorSeed';
import type {
  Activity,
  AssistantMessage,
  Availability,
  DoctorPatient,
  DoctorPreferences,
  DoctorProfile,
  DoctorState,
  RecordShare,
  Visit,
  VisitType,
} from '../types/doctor';
import { todayKey } from '../utils/dates';
import { createId } from '../utils/id';
import { closedReason, formatDay, slotTaken, slotsOn } from '../utils/schedule';
import {
  DOCTOR_STORAGE_KEY,
  DOCTOR_THEME_KEY,
  loadDoctorState,
  loadDoctorTheme,
  parseDoctorState,
} from './doctorPersistence';

export type DoctorModal =
  | { kind: 'visit'; id: string }
  | { kind: 'book'; patientId?: string; date?: string }
  | { kind: 'reschedule'; id: string }
  | { kind: 'calendar' }
  | { kind: 'patient-form'; id?: string }
  | { kind: 'record'; id: string }
  | { kind: 'share'; patientId: string }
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

type NoticeTopic = 'appointmentReminders' | 'recordAlerts' | 'assistantNotifications';

export type PatientDraft = Pick<
  DoctorPatient,
  'name' | 'gender' | 'dateOfBirth' | 'phone' | 'email' | 'city' | 'status' | 'conditions'
>;

interface DoctorStore extends DoctorState {
  patientById: (id: string) => DoctorPatient | undefined;
  approveVisit: (id: string) => string | null;
  setVisitStatus: (id: string, status: 'Rejected' | 'Cancelled' | 'Completed' | 'No-show') => void;
  bookVisit: (patientId: string, date: string, time: string, type: VisitType) => string | null;
  rescheduleVisit: (id: string, date: string, time: string) => string | null;
  /** Adds a patient, or updates the one with `id`. Returns the patient's id. */
  savePatient: (draft: PatientDraft, id?: string) => string;
  addShare: (share: Omit<RecordShare, 'id' | 'sharedOn'>) => 'added' | 'updated';
  removeShare: (id: string) => void;
  saveAvailability: (availability: Availability) => void;
  saveProfile: (changes: Partial<DoctorProfile>) => void;
  setPreference: (key: keyof DoctorPreferences, value: boolean) => void;
  clearPreferences: () => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  typing: boolean;
  /** Returns false (and sends nothing) while a reply is pending or there is nothing to send. */
  ask: (text: string, fileName?: string) => boolean;
  askAboutRecord: (recordId: string) => boolean;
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
const MAX_ACTIVITY = 60;
let nextToast = 1;

const withNotice = (state: DoctorState, topic: NoticeTopic, text: string): DoctorState =>
  state.preferences[topic]
    ? {
        ...state,
        notifications: [
          { id: createId('dnote'), text, createdAt: new Date().toISOString(), read: false },
          ...state.notifications,
        ],
      }
    : state;

const withActivity = (
  state: DoctorState,
  kind: Activity['kind'],
  title: string,
  detail: string,
  patientId: string,
): DoctorState => ({
  ...state,
  activity: [
    { id: createId('act'), kind, title, detail, at: new Date().toISOString(), patientId },
    ...state.activity,
  ].slice(0, MAX_ACTIVITY),
});

const withVisit = (state: DoctorState, id: string, changes: Partial<Visit>): DoctorState => ({
  ...state,
  visits: state.visits.map((visit) => (visit.id === id ? { ...visit, ...changes } : visit)),
});

const message = (from: AssistantMessage['from'], reply: Reply): AssistantMessage => ({
  id: createId('msg'),
  from,
  at: new Date().toISOString(),
  ...reply,
});

export function DoctorProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(loadDoctorState);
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
      localStorage.setItem(DOCTOR_STORAGE_KEY, json);
    } catch (error) {
      console.error('Unable to save MediVault doctor data to local storage.', error);
      notify('Changes are active for this session but could not be saved in this browser.');
    }
  }, [state, notify]);

  // Another tab saved something: show it here too, instead of overwriting it with older data.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === DOCTOR_THEME_KEY) setTheme(event.newValue === 'dark' ? 'dark' : 'light');
      if (event.key !== DOCTOR_STORAGE_KEY || !event.newValue) return;
      const next = parseDoctorState(event.newValue);
      lastSaved.current = JSON.stringify(next);
      setState(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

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

  const actions = useMemo(() => {
    const { patients, visits, records, shares, availability } = state;
    const patientById = (id: string) => patients.find((patient) => patient.id === id);
    const nameOf = (id: string) => patientById(id)?.name ?? 'Patient';

    /** Why a visit cannot be placed on this slot, or null when it can. */
    const slotProblem = (date: string, time: string, ignoreId?: string): string | null => {
      if (!date || !time) return 'Choose a date and an available time.';
      const closed = closedReason(availability, date);
      if (closed) return closed;
      return slotsOn(availability, visits, date, ignoreId).some(
        (slot) => slot.time === time && slot.free,
      )
        ? null
        : 'That time is no longer available. Choose another slot.';
    };

    const reply = (question: AssistantMessage, answer: Reply): boolean => {
      if (replyTimer.current !== null) return false;
      setState((current) => ({ ...current, messages: [...current.messages, question] }));
      setTyping(true);
      replyTimer.current = window.setTimeout(() => {
        replyTimer.current = null;
        setTyping(false);
        setState((current) => {
          const next = {
            ...current,
            messages: [...current.messages, message('assistant', answer)],
          };
          return answer.fileName
            ? withNotice(
                next,
                'assistantNotifications',
                `The summary of "${answer.fileName}" is ready.`,
              )
            : next;
        });
      }, REPLY_DELAY_MS);
      return true;
    };

    return {
      patientById,

      approveVisit(id: string): string | null {
        const visit = visits.find((item) => item.id === id);
        if (!visit || visit.status !== 'Pending') return 'This request was already answered.';
        if (slotTaken(visits, visit.date, visit.time, id)) {
          return 'You already have a confirmed appointment at this time. Reschedule or reject the request.';
        }
        const when = `${formatDay(visit.date)} at ${visit.time}`;
        setState((current) =>
          withNotice(
            withActivity(
              withVisit(current, id, { status: 'Confirmed' }),
              'appointment',
              'Appointment approved',
              `for ${nameOf(visit.patientId)}`,
              visit.patientId,
            ),
            'appointmentReminders',
            `Appointment with ${nameOf(visit.patientId)} confirmed for ${when}.`,
          ),
        );
        return null;
      },

      setVisitStatus(id: string, status: 'Rejected' | 'Cancelled' | 'Completed' | 'No-show') {
        const visit = visits.find((item) => item.id === id);
        if (!visit) return;
        const label = status === 'No-show' ? 'marked as no-show' : status.toLowerCase();
        setState((current) =>
          withActivity(
            withVisit(current, id, { status }),
            'appointment',
            `Appointment ${label}`,
            `for ${nameOf(visit.patientId)}`,
            visit.patientId,
          ),
        );
      },

      bookVisit(patientId: string, date: string, time: string, type: VisitType): string | null {
        if (!patientById(patientId)) return 'Choose a patient.';
        const problem = slotProblem(date, time);
        if (problem) return problem;
        const visit: Visit = {
          id: createId('visit'),
          patientId,
          date,
          time,
          type,
          status: 'Confirmed',
        };
        setState((current) =>
          withNotice(
            withActivity(
              { ...current, visits: [visit, ...current.visits] },
              'appointment',
              'Appointment booked',
              `for ${nameOf(patientId)}`,
              patientId,
            ),
            'appointmentReminders',
            `Appointment with ${nameOf(patientId)} booked for ${formatDay(date)} at ${time}.`,
          ),
        );
        return null;
      },

      rescheduleVisit(id: string, date: string, time: string): string | null {
        const visit = visits.find((item) => item.id === id);
        if (!visit) return 'This appointment no longer exists.';
        const problem = slotProblem(date, time, id);
        if (problem) return problem;
        setState((current) =>
          withNotice(
            withActivity(
              withVisit(current, id, { date, time, status: 'Confirmed' }),
              'appointment',
              'Appointment rescheduled',
              `for ${nameOf(visit.patientId)}`,
              visit.patientId,
            ),
            'appointmentReminders',
            `Appointment with ${nameOf(visit.patientId)} moved to ${formatDay(date)} at ${time}.`,
          ),
        );
        return null;
      },

      savePatient(draft: PatientDraft, id?: string): string {
        if (id) {
          setState((current) => ({
            ...current,
            patients: current.patients.map((patient) =>
              patient.id === id ? { ...patient, ...draft } : patient,
            ),
          }));
          return id;
        }
        const highest = Math.max(0, ...patients.map((item) => Number(item.pid.slice(3)) || 0));
        const patient: DoctorPatient = {
          ...draft,
          id: createId('pat'),
          pid: `MV-${String(highest + 1).padStart(5, '0')}`,
          summary: `${draft.name} was added on ${formatDay(todayKey())}. No medical summary is available yet.`,
          lastVisit: '',
          registeredOn: todayKey(),
        };
        setState((current) =>
          withActivity(
            { ...current, patients: [patient, ...current.patients] },
            'patient',
            'New patient registered',
            patient.name,
            patient.id,
          ),
        );
        return patient.id;
      },

      addShare(share: Omit<RecordShare, 'id' | 'sharedOn'>): 'added' | 'updated' {
        const existing = shares.find(
          (item) => item.patientId === share.patientId && item.doctorName === share.doctorName,
        );
        setState((current) =>
          withNotice(
            withActivity(
              {
                ...current,
                shares: existing
                  ? current.shares.map((item) =>
                      item.id === existing.id ? { ...item, permission: share.permission } : item,
                    )
                  : [{ ...share, id: createId('dshare'), sharedOn: todayKey() }, ...current.shares],
              },
              'access',
              existing ? 'Record access updated' : 'Record access granted',
              `to ${share.doctorName}`,
              share.patientId,
            ),
            'recordAlerts',
            `${share.doctorName} can access the records of ${nameOf(share.patientId)}.`,
          ),
        );
        return existing ? 'updated' : 'added';
      },

      removeShare(id: string) {
        const share = shares.find((item) => item.id === id);
        if (!share) return;
        setState((current) =>
          withActivity(
            { ...current, shares: current.shares.filter((item) => item.id !== id) },
            'access',
            'Record access removed',
            `for ${share.doctorName}`,
            share.patientId,
          ),
        );
      },

      ask(text: string, fileName?: string): boolean {
        const clean = text.trim();
        if (!clean && !fileName) return false;
        const previous = [...state.messages].reverse().find((item) => item.from === 'assistant');
        return reply(
          message('doctor', { text: clean || 'Summarize this report', fileName }),
          fileName ? summarizeUpload(fileName) : answerFor(clean, previous),
        );
      },

      askAboutRecord(recordId: string): boolean {
        const record = records.find((item) => item.id === recordId);
        const patient = record && patientById(record.patientId);
        if (!record || !patient) return false;
        return reply(
          message('doctor', {
            text: `Summarize this report of ${patient.name}`,
            fileName: record.title,
          }),
          state.preferences.assistantUsesRecords
            ? summarizeRecord(record, patient)
            : {
                text: 'The assistant is not allowed to use record details. Turn on "Allow assistant to use record metadata" in Account Settings to summarize patient records.',
              },
        );
      },
    };
  }, [state]);

  const value = useMemo<DoctorStore>(
    () => ({
      ...state,
      ...actions,
      saveAvailability: (availability) => setState((current) => ({ ...current, availability })),
      saveProfile: (changes) =>
        setState((current) => ({ ...current, profile: { ...current.profile, ...changes } })),
      setPreference: (key, on) =>
        setState((current) => ({
          ...current,
          preferences: { ...current.preferences, [key]: on },
        })),
      clearPreferences: () => {
        setState((current) => ({ ...current, preferences: DEFAULT_PREFERENCES }));
        setTheme('light');
      },
      markNotificationRead: (id) =>
        setState((current) => ({
          ...current,
          notifications: current.notifications.map((item) =>
            item.id === id ? { ...item, read: true } : item,
          ),
        })),
      markAllNotificationsRead: () =>
        setState((current) => ({
          ...current,
          notifications: current.notifications.map((item) => ({ ...item, read: true })),
        })),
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
    [state, actions, typing, cancelReply, modal, closeModal, toasts, notify, collapsed, theme],
  );
  return <DoctorContext.Provider value={value}>{children}</DoctorContext.Provider>;
}

export function useDoctor(): DoctorStore {
  const store = useContext(DoctorContext);
  if (!store) throw new Error('useDoctor must be used inside <DoctorProvider>');
  return store;
}
