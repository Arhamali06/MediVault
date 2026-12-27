import { CHECKS, requiredDocuments } from '../config/doctorDocuments';
import { ADMIN_ID } from '../config/roles';
import type {
  Account,
  AdminNotice,
  ApplicantDetails,
  AuditEntry,
  AuditKind,
  ClinicDoctor,
  ClinicState,
  DoctorApplication,
} from '../types/clinic';

/**
 * Sample data of the Admin Dashboard. It is worked out from the people, appointments and shares that
 * already exist, so the numbers an Admin sees always agree with the other two dashboards.
 */

export type ClinicBase = Omit<ClinicState, 'accounts' | 'applications' | 'audit' | 'adminNotices'>;

type Applicant = Omit<ClinicDoctor, 'schedule'>;

const applicant = (
  number: number,
  name: string,
  verification: ClinicDoctor['verification'],
  details: Pick<
    Applicant,
    'specialty' | 'qualifications' | 'experience' | 'about' | 'hospital' | 'licenseNumber'
  >,
): Applicant => ({
  id: `doc-${number}`,
  name,
  displayName: name,
  verification,
  phone: `+92 300 21001${String(number).padStart(2, '0')}`,
  email: `${name.slice(4).toLowerCase().replace(' ', '.')}@medivault.com`,
  address: `${details.hospital.split(', ')[1]}, Pakistan`,
  photo: '',
  fee: null,
  rating: 0,
  reviews: 0,
  avatar: 'none',
  ...details,
});

/** Doctors who are waiting for verification, were rejected or are suspended. */
export const SAMPLE_APPLICANTS: Applicant[] = [
  applicant(8, 'Dr. Bilal Siddiqui', 'Pending', {
    specialty: 'Pediatrician',
    qualifications: 'MBBS, FCPS (Pediatrics)',
    experience: 6,
    about: 'Vaccinations, growth and common illnesses of children.',
    hospital: 'Aziz Bhatti Hospital, Gujrat',
    licenseNumber: 'PMC-2020-70811',
  }),
  applicant(9, 'Dr. Mahnoor Tariq', 'Pending', {
    specialty: 'Gynecologist',
    qualifications: 'MBBS, MCPS (Gynecology)',
    experience: 7,
    about: 'Pregnancy care and women’s health.',
    hospital: 'Fatima Memorial, Lahore',
    licenseNumber: 'PMC-2019-80924',
  }),
  applicant(10, 'Dr. Zeeshan Iqbal', 'Pending', {
    specialty: 'Psychiatrist',
    qualifications: 'MBBS, FCPS (Psychiatry)',
    experience: 9,
    about: 'Anxiety, depression and sleep problems.',
    hospital: 'Jinnah Medical Centre, Karachi',
    licenseNumber: 'PMC-2017-91037',
  }),
  applicant(11, 'Dr. Kiran Farooq', 'Pending', {
    specialty: 'Dermatologist',
    qualifications: 'MBBS, Diploma in Dermatology',
    experience: 3,
    about: 'General skin care.',
    hospital: 'City Clinic, Gujrat',
    licenseNumber: 'PMC-2023-11145',
  }),
  applicant(12, 'Dr. Adeel Qureshi', 'Rejected', {
    specialty: 'Cardiologist',
    qualifications: 'MBBS',
    experience: 2,
    about: 'General medicine with an interest in heart disease.',
    hospital: 'Shifa Hospital, Lahore',
    licenseNumber: 'PMC-2024-12258',
  }),
  applicant(13, 'Dr. Saima Chaudhry', 'Verified', {
    specialty: 'General Physician',
    qualifications: 'MBBS, MRCGP',
    experience: 14,
    about: 'Family medicine and long-term conditions.',
    hospital: 'Aga Khan Clinic, Karachi',
    licenseNumber: 'PMC-2012-13369',
  }),
];

const HOUR = 3600000;
const DAY = 24 * HOUR;
const before = (iso: string, ms: number): string =>
  new Date(new Date(iso).getTime() - ms).toISOString();
const ago = (ms: number): string => new Date(Date.now() - ms).toISOString();

/** Days since each sample doctor registered; the rest of the list is in hours. */
const DOCTOR_AGE: Record<string, number> = {
  'doc-1': 410 * DAY,
  'doc-2': 372 * DAY,
  'doc-3': 318 * DAY,
  'doc-4': 262 * DAY,
  'doc-5': 171 * DAY,
  'doc-6': 118 * DAY,
  'doc-7': 430 * DAY,
  'doc-8': 5 * HOUR,
  'doc-9': 29 * HOUR,
  'doc-10': 3 * DAY,
  'doc-11': 4 * DAY,
  'doc-12': 41 * DAY,
  'doc-13': 143 * DAY,
};
/** People with a demo sign-in (config/mockAuth.ts) were here today, and are not suspended. */
const DEMO_PEOPLE = ['pat-arham', 'pat-124', 'doc-7', 'doc-2'];
const SUSPENDED = ['pat-31', 'pat-77', 'pat-146', 'pat-203', 'doc-13'];

/** One account for every person, always the same for the same data. */
export function createAccounts(state: ClinicBase): Account[] {
  const firstVisit = new Map<string, string>();
  state.appointments.forEach((visit) => {
    const known = firstVisit.get(visit.patientId);
    if (!known || visit.createdAt < known) firstVisit.set(visit.patientId, visit.createdAt);
  });
  const accepted = new Set(
    state.appointments.filter((visit) => visit.acceptedAt).map((visit) => visit.patientId),
  );
  const account = (id: string, registeredAt: string, index: number): Account => {
    const age = Date.now() - new Date(registeredAt).getTime();
    // Most people were here in the last weeks; a few have not signed in for months.
    const away =
      index % 11 === 5 ? 100 * DAY : ((index * 13) % 60) * DAY + ((index % 9) + 2) * HOUR;
    const lastLoginAt = DEMO_PEOPLE.includes(id)
      ? ago((index % 5) * HOUR + HOUR)
      : ago(Math.min(away, age * 0.8));
    return {
      id,
      status: SUSPENDED.includes(id) ? 'Suspended' : 'Active',
      registeredAt,
      lastLoginAt,
    };
  };
  const patients = state.patients.map((patient, index) => {
    const visit = firstVisit.get(patient.id);
    const minutes = ((index * 53) % 600) * 60000;
    if (patient.id === 'pat-arham') return account(patient.id, ago(345 * DAY), index);
    if (!visit) return account(patient.id, ago((2 + index * 9) * HOUR), index);
    const days = !accepted.has(patient.id)
      ? 0
      : index % 4 === 0
        ? 1 + (index % 7)
        : 1 + ((index * 29) % 170);
    return account(patient.id, before(visit, days * DAY + minutes), index);
  });
  const doctors = state.doctors.map((doctor, index) => ({
    ...account(doctor.id, ago(DOCTOR_AGE[doctor.id] ?? DAY), index),
    // Before the verification a doctor cannot sign in.
    ...(doctor.verification !== 'Verified' && { lastLoginAt: '' }),
  }));
  return [...patients, ...doctors];
}

const WOMEN = ['doc-2', 'doc-4', 'doc-5', 'doc-9', 'doc-11', 'doc-13'];
const NO_DETAILS: ApplicantDetails = {
  cnic: '',
  dateOfBirth: '',
  gender: '',
  college: '',
  graduationYear: '',
  licenseExpiry: '',
};

const REJECTION =
  'The license number could not be matched with the submitted certificate. Please apply again with a valid license.';

const COLLEGES = [
  'King Edward Medical University',
  'Nawaz Sharif Medical College',
  'Dow Medical College',
];

export const createApplications = (state: ClinicBase): DoctorApplication[] =>
  state.doctors.map((doctor) => {
    const submittedAt = ago(DOCTOR_AGE[doctor.id] ?? DAY);
    const surname = doctor.name.split(' ').pop();
    const documents: DoctorApplication['documents'] = [
      { kind: 'CNIC front', fileName: `CNIC front ${surname}.jpg`, fileId: '' },
      { kind: 'CNIC back', fileName: `CNIC back ${surname}.jpg`, fileId: '' },
      { kind: 'Medical license', fileName: `License ${surname}.pdf`, fileId: '' },
      { kind: 'Degree certificate', fileName: `Degree ${surname}.pdf`, fileId: '' },
      { kind: 'Specialization certificate', fileName: `Certificate ${surname}.pdf`, fileId: '' },
    ];
    const isSample = doctor.id in DOCTOR_AGE;
    const number = Number(doctor.id.slice(4)) || 0;
    const thisYear = new Date().getFullYear();
    const graduated = thisYear - doctor.experience - 1;
    const needed = requiredDocuments(doctor.specialty);
    return {
      id: doctor.id,
      submittedAt,
      stage: ['doc-8', 'doc-9', 'doc-11'].includes(doctor.id) ? 'New' : 'Under Review',
      reviewedAt: doctor.verification === 'Pending' ? '' : before(submittedAt, -DAY),
      reason: doctor.verification === 'Rejected' ? REJECTION : '',
      updatedAt: '',
      // People who registered are read from the saved data; only the samples get made-up details.
      details: isSample
        ? {
            cnic: `34201-${String(number).padStart(7, '0')}-${WOMEN.includes(doctor.id) ? 2 : 1}`,
            dateOfBirth: `${graduated - 24}-03-${String(number + 10).padStart(2, '0')}`,
            gender: WOMEN.includes(doctor.id) ? 'Female' : 'Male',
            college: COLLEGES[number % COLLEGES.length],
            graduationYear: String(graduated),
            licenseExpiry: `${thisYear + 2}-12-31`,
          }
        : NO_DETAILS,
      documents: isSample
        ? documents.filter(
            ({ kind }) =>
              needed.includes(kind) && !(doctor.id === 'doc-11' && kind === 'Degree certificate'),
          )
        : [],
      requested: [],
      checks: doctor.verification === 'Verified' ? CHECKS.map(({ id }) => id) : [],
    };
  });

/** The audit log of everything that happened before the log existed, newest first. */
export function createAudit(
  state: ClinicBase,
  accounts: Account[],
  applications: DoctorApplication[],
): AuditEntry[] {
  const entries: AuditEntry[] = [];
  const add = (kind: AuditKind, at: string, detail: string, actorId: string, userId = '') =>
    entries.push({ id: `log-${entries.length + 1}`, kind, detail, actorId, userId, at });
  const doctors = new Map(state.doctors.map((doctor) => [doctor.id, doctor]));
  const patients = new Map(state.patients.map((patient) => [patient.id, patient]));
  const nameOf = (id: string) => (doctors.get(id) ?? patients.get(id))?.name ?? 'Unknown';

  accounts.forEach(({ id, status, registeredAt }, index) => {
    const isDoctor = doctors.has(id);
    add(
      isDoctor ? 'doctor-registered' : 'patient-registered',
      registeredAt,
      isDoctor
        ? `${nameOf(id)} registered and applied for verification.`
        : `${nameOf(id)} joined MediVault.`,
      id,
    );
    if (status === 'Suspended') {
      const suspendedAt = ago(Math.min((2 + (index % 25)) * DAY, 40 * DAY));
      add('account-suspended', suspendedAt, `${nameOf(id)}'s account was suspended.`, ADMIN_ID, id);
    }
  });
  applications.forEach(({ id, reviewedAt }) => {
    if (!reviewedAt) return;
    const approved = doctors.get(id)?.verification === 'Verified';
    add(
      approved ? 'doctor-approved' : 'doctor-rejected',
      reviewedAt,
      `The verification of ${nameOf(id)} was ${approved ? 'approved' : 'rejected'}.`,
      ADMIN_ID,
      id,
    );
  });
  state.appointments.forEach(({ createdAt, patientId, doctorId }) =>
    add(
      'appointment-requested',
      createdAt,
      `${nameOf(patientId)} requested an appointment with ${nameOf(doctorId)}.`,
      patientId,
      doctorId,
    ),
  );
  state.shares.forEach(({ createdAt, patientId, doctorId, recordIds }, index) => {
    const day = new Date(`${createdAt.slice(0, 10)}T09:00:00`).getTime();
    if (Number.isNaN(day)) return;
    add(
      'access-granted',
      new Date(Math.min(day + index * 3 * 60000, Date.now())).toISOString(),
      `${nameOf(patientId)} gave ${nameOf(doctorId)} access to ${recordIds.length} medical record${recordIds.length === 1 ? '' : 's'}.`,
      patientId,
      doctorId,
    );
  });
  return entries.sort((a, b) => b.at.localeCompare(a.at));
}

export function createAdminNotices(
  state: ClinicBase,
  accounts: Account[],
  applications: DoctorApplication[],
): AdminNotice[] {
  const notices: Omit<AdminNotice, 'id'>[] = [];
  const nameOf = (id: string) =>
    [...state.doctors, ...state.patients].find((person) => person.id === id)?.name ?? 'Unknown';
  applications
    .filter((item) => !item.reviewedAt)
    .forEach((item) =>
      notices.push({
        topic: 'verification',
        title: 'New doctor application',
        text: `${nameOf(item.id)} is waiting for verification.`,
        userId: item.id,
        createdAt: item.submittedAt,
        read: item.stage !== 'New',
      }),
    );
  const patientIds = new Set(state.patients.map((patient) => patient.id));
  accounts
    .filter((item) => patientIds.has(item.id) && item.registeredAt > ago(4 * DAY))
    .forEach((item) =>
      notices.push({
        topic: 'user',
        title: 'New patient registration',
        text: `${nameOf(item.id)} created a patient account.`,
        userId: item.id,
        createdAt: item.registeredAt,
        read: true,
      }),
    );
  notices.push({
    topic: 'platform',
    title: 'Admin Dashboard is ready',
    text: 'You can now verify doctors, manage accounts and follow the activity on MediVault.',
    userId: '',
    createdAt: ago(6 * DAY),
    read: true,
  });
  return notices
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((item, index) => ({ id: `anote-${index + 1}`, ...item }));
}

export function withAdminData(state: ClinicBase): ClinicState {
  const accounts = createAccounts(state);
  const applications = createApplications(state);
  return {
    ...state,
    accounts,
    applications,
    audit: createAudit(state, accounts, applications),
    adminNotices: createAdminNotices(state, accounts, applications),
  };
}
