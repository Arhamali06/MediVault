import { newDoctor } from '../../data/clinicSeed';
import type { ClinicPatient, ClinicState } from '../../types/clinic';
import { createId } from '../../utils/id';
import { getClinic, isClinicSaved, updateClinic } from './clinicStore';
import { withAdminNotice, withAudit } from './events';

/**
 * Adds the people who sign up to the shared data, so the Admin and the other dashboards see them.
 * Passwords do not come here (see services/auth). Functions return the new id, or null when the
 * browser could not store the data.
 */

export type NewPatient = Pick<
  ClinicPatient,
  'name' | 'email' | 'phone' | 'dateOfBirth' | 'gender' | 'bloodGroup' | 'address'
>;

export interface NewDoctor {
  name: string;
  email: string;
  phone: string;
  specialization: string;
  licenseNumber: string;
  qualifications: string;
  experience: number;
  hospital: string;
}

/** The sign-up form asks for the field; everywhere else a doctor is shown by title. */
const SPECIALTY_OF: Record<string, string> = {
  Cardiology: 'Cardiologist',
  Dermatology: 'Dermatologist',
  Endocrinology: 'Endocrinologist',
  'General Medicine': 'General Physician',
  Gynecology: 'Gynecologist',
  Neurology: 'Neurologist',
  Orthopedics: 'Orthopedic',
  Pediatrics: 'Pediatrician',
  Psychiatry: 'Psychiatrist',
  Other: 'Other Specialist',
};

/** True when a patient or doctor already uses this email address. */
export const isEmailInUse = (email: string): boolean => {
  const { patients, doctors } = getClinic();
  const wanted = email.trim().toLowerCase();
  return [...patients, ...doctors].some((person) => person.email.trim().toLowerCase() === wanted);
};

/** Saves a new person together with an active account, or changes nothing. */
function register(
  id: string,
  add: (state: ClinicState, now: string) => ClinicState,
): string | null {
  const before = getClinic();
  const now = new Date().toISOString();
  updateClinic((state) => ({
    ...add(state, now),
    accounts: [...state.accounts, { id, status: 'Active', registeredAt: now, lastLoginAt: '' }],
  }));
  if (isClinicSaved()) return id;
  updateClinic(() => before);
  return null;
}

export function registerPatient(details: NewPatient): string | null {
  const id = createId('pat');
  return register(id, (state) => {
    const last = Math.max(0, ...state.patients.map(({ pid }) => Number(pid.slice(3)) || 0));
    const patient: ClinicPatient = {
      ...details,
      id,
      pid: `MV-${String(last + 1).padStart(5, '0')}`,
      displayName: '',
      savedDoctorIds: [],
    };
    return withAdminNotice(
      withAudit(
        { ...state, patients: [...state.patients, patient] },
        'patient-registered',
        `${details.name} joined MediVault.`,
        id,
      ),
      'user',
      'New patient registration',
      `${details.name} created a patient account.`,
      id,
    );
  });
}

/** The doctor starts as Pending: hidden from patients and unable to sign in until an Admin decides. */
export function registerDoctor(details: NewDoctor): string | null {
  const id = createId('doc');
  const { specialization, hospital, ...rest } = details;
  const name = /^dr\b/i.test(rest.name) ? rest.name : `Dr. ${rest.name}`;
  return register(id, (state, now) =>
    withAdminNotice(
      withAudit(
        {
          ...state,
          doctors: [
            ...state.doctors,
            newDoctor(id, {
              ...rest,
              name,
              displayName: name,
              specialty: SPECIALTY_OF[specialization] ?? specialization,
              hospital: hospital || 'Not provided',
            }),
          ],
          applications: [
            ...state.applications,
            { id, submittedAt: now, stage: 'New', reviewedAt: '', reason: '', documents: [] },
          ],
        },
        'doctor-registered',
        `${name} registered and applied for verification.`,
        id,
      ),
      'verification',
      'New doctor application',
      `${name} is waiting for verification.`,
      id,
    ),
  );
}
