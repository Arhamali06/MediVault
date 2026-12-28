import { newDoctor } from '../../data/clinicSeed';
import { DOCUMENTS } from '../../config/doctorDocuments';
import type {
  ApplicantDetails,
  ClinicPatient,
  ClinicState,
  DoctorApplication,
  DoctorDocument,
} from '../../types/clinic';
import { deleteFile } from '../../utils/fileStore';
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
  /** Where the doctor works. Patients can see it. */
  city: string;
  photo: string;
  /** Only for the Admin. */
  details: ApplicantDetails;
  documents: DoctorDocument[];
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

/** True when a patient or doctor, other than `exceptId`, already uses this email address. */
export const isEmailInUse = (email: string, exceptId = ''): boolean => {
  const { patients, doctors } = getClinic();
  const wanted = email.trim().toLowerCase();
  return [...patients, ...doctors].some(
    (person) => person.id !== exceptId && person.email.trim().toLowerCase() === wanted,
  );
};

const compact = (value: string): string => value.replace(/[^a-z0-9]/gi, '').toLowerCase();

/** True when another doctor already registered with this CNIC number. */
export const isCnicInUse = (cnic: string, exceptId = ''): boolean =>
  getClinic().applications.some(
    (item) =>
      item.id !== exceptId && item.details.cnic && compact(item.details.cnic) === compact(cnic),
  );

/** True when another doctor already registered with this PMDC number. */
export const isLicenseInUse = (license: string, exceptId = ''): boolean =>
  getClinic().doctors.some(
    (item) => item.id !== exceptId && compact(item.licenseNumber) === compact(license),
  );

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
  const { specialization, hospital, city, details: applicant, documents, ...rest } = details;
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
              address: `${city}, Pakistan`,
            }),
          ],
          applications: [
            ...state.applications,
            {
              id,
              submittedAt: now,
              stage: 'New',
              reviewedAt: '',
              reason: '',
              updatedAt: '',
              details: applicant,
              documents,
              requested: [],
              checks: [],
            },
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

/* ---- Corrections the Admin asked for ---- */

/** The open request for this doctor, or null when there is nothing to change. */
export function openCorrection(doctorId: string): DoctorApplication | null {
  const { applications, doctors } = getClinic();
  const application = applications.find((item) => item.id === doctorId);
  const isPending = doctors.find((item) => item.id === doctorId)?.verification === 'Pending';
  return isPending && application?.stage === 'Changes Requested' ? application : null;
}

export interface Correction {
  documents: DoctorDocument[];
  cnic: string;
  licenseNumber: string;
  licenseExpiry: string;
}

/** Replaces the requested documents. The Admin has to check everything again. */
export function correctApplication(doctorId: string, changes: Correction): string | null {
  const application = openCorrection(doctorId);
  if (!application) return 'This request is no longer open. Sign in again to see your application.';
  const sent = new Set(changes.documents.map(({ kind }) => kind));
  if (application.requested.some((kind) => !sent.has(kind))) {
    return 'Add every document the administrator asked for.';
  }
  const before = getClinic();
  const now = new Date().toISOString();
  updateClinic((state) => {
    const name = state.doctors.find((item) => item.id === doctorId)?.name ?? '';
    const next: ClinicState = {
      ...state,
      doctors: state.doctors.map((item) =>
        item.id === doctorId ? { ...item, licenseNumber: changes.licenseNumber } : item,
      ),
      applications: state.applications.map((item) =>
        item.id === doctorId
          ? {
              ...item,
              stage: 'Under Review',
              reason: '',
              updatedAt: now,
              details: {
                ...item.details,
                cnic: changes.cnic,
                licenseExpiry: changes.licenseExpiry,
              },
              documents: DOCUMENTS.flatMap(({ kind }) =>
                (sent.has(kind) ? changes : item).documents.filter((doc) => doc.kind === kind),
              ),
              requested: [],
              checks: [],
            }
          : item,
      ),
    };
    return withAdminNotice(
      withAudit(next, 'documents-updated', `${name} sent the requested documents.`, doctorId),
      'verification',
      'Doctor sent new documents',
      `${name} sent the documents you asked for.`,
      doctorId,
    );
  });
  if (!isClinicSaved()) {
    updateClinic(() => before);
    return 'Your documents could not be saved in this browser. Free up storage and try again.';
  }
  application.documents
    .filter(({ kind, fileId }) => fileId && sent.has(kind))
    .forEach(({ fileId }) => void deleteFile(fileId));
  return null;
}
