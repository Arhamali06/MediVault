import type { Activity, ClinicState, NoticeTopic } from '../../types/clinic';
import { createId } from '../../utils/id';

const MAX_ACTIVITY = 60;
const MAX_NOTICES = 60;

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

export const nameOfPatient = (state: ClinicState, id: string): string =>
  state.patients.find((patient) => patient.id === id)?.name ?? 'Patient';
export const nameOfDoctor = (state: ClinicState, id: string): string =>
  state.doctors.find((doctor) => doctor.id === id)?.name ?? 'the doctor';
