import type {
  Availability,
  CareNote,
  ClinicPatient,
  ClinicState,
  DoctorDetails,
  HistoryEntry,
  HistoryKind,
} from '../../types/clinic';
import { createId } from '../../utils/id';
import { isAssociated } from './access';
import { getClinic, updateClinic } from './clinicStore';

/** Changes people make to their own profile, history and notes. */

/* ---- Patients ---- */

export const savePatient = (
  patientId: string,
  changes: Partial<Omit<ClinicPatient, 'id' | 'pid'>>,
): void =>
  updateClinic((state) => ({
    ...state,
    patients: state.patients.map((patient) =>
      patient.id === patientId ? { ...patient, ...changes } : patient,
    ),
  }));

export type HistoryDraft = { kind: HistoryKind; title: string; detail: string };

/**
 * Adds an entry, or changes the one with `id`. Whatever a patient writes is patient-entered: editing
 * an entry a doctor had verified removes that mark, because the doctor did not see the new text.
 */
export function saveHistoryEntry(
  patientId: string,
  draft: HistoryDraft,
  id?: string,
): string | null {
  const title = draft.title.trim();
  if (!title) return 'Enter a name.';
  const entries = getClinic().history.filter((item) => item.patientId === patientId);
  if (id && !entries.some((item) => item.id === id)) return 'This entry no longer exists.';
  const twin = entries.some(
    (item) =>
      item.id !== id &&
      item.kind === draft.kind &&
      item.title.toLowerCase() === title.toLowerCase(),
  );
  if (twin) return `"${title}" is already in this list.`;
  const entry: HistoryEntry = {
    id: id ?? createId('history'),
    patientId,
    kind: draft.kind,
    title,
    detail: draft.detail.trim(),
    verifiedBy: '',
    updatedAt: new Date().toISOString(),
  };
  updateClinic((state) => ({
    ...state,
    history: id
      ? state.history.map((item) => (item.id === id ? entry : item))
      : [...state.history, entry],
  }));
  return null;
}

export const removeHistoryEntry = (patientId: string, id: string): void =>
  updateClinic((state) => ({
    ...state,
    history: state.history.filter((item) => item.id !== id || item.patientId !== patientId),
  }));

/* ---- Doctors ---- */

const changeDoctor = (
  state: ClinicState,
  doctorId: string,
  changes: Partial<DoctorDetails> | { schedule: Availability },
): ClinicState => ({
  ...state,
  doctors: state.doctors.map((doctor) =>
    doctor.id === doctorId ? { ...doctor, ...changes } : doctor,
  ),
});

const EDITABLE: readonly (keyof DoctorDetails)[] = [
  'name',
  'displayName',
  'specialty',
  'qualifications',
  'experience',
  'about',
  'hospital',
  'licenseNumber',
  'phone',
  'email',
  'address',
  'photo',
];

/** Copies only the fields a doctor may edit, so a verification status that is passed in is ignored. */
export function saveDoctorDetails(doctorId: string, changes: Partial<DoctorDetails>): void {
  const allowed = Object.fromEntries(
    EDITABLE.filter((key) => changes[key] !== undefined).map((key) => [key, changes[key]]),
  ) as Partial<DoctorDetails>;
  updateClinic((state) => changeDoctor(state, doctorId, allowed));
}

export const saveSchedule = (doctorId: string, schedule: Availability): void =>
  updateClinic((state) => changeDoctor(state, doctorId, { schedule }));

/** Saves a doctor's own notes about one of their patients. */
export function saveCareNote(
  doctorId: string,
  patientId: string,
  changes: Partial<Pick<CareNote, 'status' | 'conditions'>>,
): string | null {
  if (!isAssociated(getClinic(), doctorId, patientId)) return 'This is not one of your patients.';
  updateClinic((state) => {
    const isIt = (note: CareNote) => note.doctorId === doctorId && note.patientId === patientId;
    const found = state.careNotes.some(isIt);
    const created: CareNote = {
      id: createId('care'),
      doctorId,
      patientId,
      status: 'Active',
      conditions: [],
      summary: '',
      ...changes,
    };
    return {
      ...state,
      careNotes: found
        ? state.careNotes.map((note) => (isIt(note) ? { ...note, ...changes } : note))
        : [created, ...state.careNotes],
    };
  });
  return null;
}

/* ---- Notifications ---- */

/** Marks one notification of a person as read, or all of them. */
export const markNoticesRead = (userId: string, id?: string): void =>
  updateClinic((state) => ({
    ...state,
    notices: state.notices.map((item) =>
      item.userId === userId && (id === undefined || item.id === id)
        ? { ...item, read: true }
        : item,
    ),
  }));
