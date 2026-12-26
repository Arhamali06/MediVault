import type { Activity, AdminTopic, AuditKind, ClinicState, NoticeTopic } from '../../types/clinic';
import { createId } from '../../utils/id';

const MAX_ACTIVITY = 60;
const MAX_NOTICES = 60;
const MAX_AUDIT = 2000;

/** Keeps the newest `limit` entries of one person and leaves everybody else's alone. */
function capped<T>(list: T[], isTheirs: (item: T) => boolean, limit: number): T[] {
  let count = 0;
  return list.filter((item) => !isTheirs(item) || ++count <= limit);
}

/** Adds a notification for a patient or doctor. */
export const withNotice = (
  state: ClinicState,
  userId: string,
  topic: NoticeTopic,
  text: string,
  requestId?: string,
): ClinicState => ({
  ...state,
  notices: capped(
    [
      {
        id: createId('notice'),
        userId,
        topic,
        text,
        createdAt: new Date().toISOString(),
        read: false,
        ...(requestId && { requestId }),
      },
      ...state.notices,
    ],
    (item) => item.userId === userId,
    MAX_NOTICES,
  ),
});

/** Adds a line to a doctor's "Recent Activity". */
export const withActivity = (
  state: ClinicState,
  doctorId: string,
  kind: Activity['kind'],
  title: string,
  detail: string,
): ClinicState => ({
  ...state,
  activity: capped(
    [
      { id: createId('act'), doctorId, kind, title, detail, at: new Date().toISOString() },
      ...state.activity,
    ],
    (item) => item.doctorId === doctorId,
    MAX_ACTIVITY,
  ),
});

/**
 * Adds a line to the audit log the Admin reads. Write who did what to whom, never the title or the
 * content of a medical record or the reason of an appointment.
 */
export const withAudit = (
  state: ClinicState,
  kind: AuditKind,
  detail: string,
  actorId: string,
  userId = '',
): ClinicState => ({
  ...state,
  audit: [
    { id: createId('log'), kind, detail, actorId, userId, at: new Date().toISOString() },
    ...state.audit,
  ].slice(0, MAX_AUDIT),
});

/** Adds a notification for the Admin. */
export const withAdminNotice = (
  state: ClinicState,
  topic: AdminTopic,
  title: string,
  text: string,
  userId = '',
): ClinicState => ({
  ...state,
  adminNotices: [
    {
      id: createId('anote'),
      topic,
      title,
      text,
      userId,
      createdAt: new Date().toISOString(),
      read: false,
    },
    ...state.adminNotices,
  ].slice(0, MAX_NOTICES),
});

export const nameOfPatient = (state: ClinicState, id: string): string =>
  state.patients.find((patient) => patient.id === id)?.name ?? 'Patient';
export const nameOfDoctor = (state: ClinicState, id: string): string =>
  state.doctors.find((doctor) => doctor.id === id)?.name ?? 'the doctor';
