import { CHECKS, DOCUMENTS } from '../config/doctorDocuments';
import {
  createAccounts,
  createAdminNotices,
  createApplications,
  createAudit,
  withAdminData,
} from '../data/adminSeed';
import { AUDIT_KINDS } from '../data/adminOptions';
import {
  PATIENT_ARHAM,
  createSampleClinic,
  newDoctor,
  refreshSampleVisits,
} from '../data/clinicSeed';
import type { ClinicBase } from '../data/adminSeed';
import type {
  Account,
  AdminNotice,
  Appointment,
  AuditEntry,
  Availability,
  CareState,
  ClinicDoctor,
  ClinicPatient,
  ClinicState,
  DoctorApplication,
  DoctorDocument,
  DaySchedule,
  FileType,
  HistoryKind,
  MedicalRecord,
  RecordRequest,
  RecordShare,
  RecordStatus,
  TimeRange,
  Verification,
} from '../types/clinic';
import { recordDateKey } from '../utils/dates';
import { createId } from '../utils/id';

/** The data all dashboards share. */
export const CLINIC_KEY = 'medivault-clinic';
/** Where earlier versions kept the patient's and the doctor's separate copies. */
const OLD_PATIENT_KEYS = ['medivault-state', 'medivault-demo-state'];
export const DOCTOR_STORAGE_KEY = 'medivault-doctor-state';

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2} (AM|PM)$/;
const FILE_TYPES: readonly FileType[] = ['PDF', 'JPG', 'PNG', 'XLS'];
const RECORD_STATUSES: readonly RecordStatus[] = [
  'Processed',
  'Processing',
  'Failed',
  'Not Processed',
];
const VISIT_STATUSES = ['Requested', 'Confirmed', 'Rejected', 'Cancelled', 'Completed', 'No-show'];
const HISTORY_KINDS: readonly HistoryKind[] = [
  'diagnosis',
  'allergy',
  'current-medication',
  'past-medication',
];
const REQUEST_STATUSES = ['Pending', 'Shared', 'Declined', 'Cancelled'];
const CARE_STATES: readonly CareState[] = ['Active', 'Follow-up', 'Inactive'];
const VERIFICATIONS: readonly Verification[] = ['Pending', 'Verified', 'Rejected'];

export const readRaw = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked
  }
};

export function readEntry(raw: string | null): Entry | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isEntry(parsed)) return parsed;
  } catch (error) {
    console.error('Unable to read saved MediVault data.', error);
  }
  return null;
}

type Entry = Record<string, unknown>;

export const isEntry = (value: unknown): value is Entry =>
  typeof value === 'object' && value !== null;
export const hasText = (entry: Entry, keys: string[]): boolean =>
  keys.every((key) => typeof entry[key] === 'string');
export const isTextList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

/** Keeps only readable entries, so one damaged item cannot break the dashboard. */
export function readList<T extends { id: string }>(
  value: unknown,
  prefix: string,
  isValid: (entry: Entry) => boolean,
  fallback: T[],
): T[] {
  if (!Array.isArray(value)) return fallback;
  const seen = new Set<string>();
  return (value.filter((entry) => isEntry(entry) && isValid(entry)) as T[]).map((entry) => {
    // Earlier versions could save the same id twice; give the repeat an id of its own.
    const item = seen.has(entry.id) ? { ...entry, id: createId(prefix) } : entry;
    seen.add(item.id);
    return item;
  });
}

/** Copies the known keys of `defaults` that `value` holds with the same type. */
export function readFields<T extends object>(value: unknown, defaults: T): T {
  const result = { ...defaults };
  if (!isEntry(value)) return result;
  (Object.keys(defaults) as (keyof T & string)[]).forEach((key) => {
    if (typeof value[key] === typeof defaults[key]) result[key] = value[key] as T[typeof key];
  });
  return result;
}

const isRange = (value: unknown): value is TimeRange =>
  isEntry(value) &&
  typeof value.from === 'number' &&
  typeof value.to === 'number' &&
  value.from < value.to;

function readAvailability(value: unknown, defaults: Availability): Availability {
  if (!isEntry(value)) return defaults;
  const saved: unknown[] = Array.isArray(value.week) ? value.week : [];
  const week = defaults.week.map<DaySchedule>((day, index) => {
    const entry = saved[index];
    if (!isEntry(entry) || typeof entry.enabled !== 'boolean' || !Array.isArray(entry.slots)) {
      return day;
    }
    return { day: day.day, enabled: entry.enabled, slots: entry.slots.filter(isRange) };
  });
  const vacation = readFields(value.vacation, defaults.vacation);
  return {
    week,
    unavailableOn: typeof value.unavailableOn === 'string' ? value.unavailableOn : '',
    message: typeof value.message === 'string' ? value.message : defaults.message,
    vacation:
      DATE_KEY.test(vacation.from) && DATE_KEY.test(vacation.to) ? vacation : defaults.vacation,
  };
}

function readDoctors(value: unknown, sample: ClinicDoctor[]): ClinicDoctor[] {
  const saved = (Array.isArray(value) ? value : []).filter(isEntry);
  const read = (entry: Entry, doctor: ClinicDoctor): ClinicDoctor => {
    const { schedule, ...details } = doctor;
    const result = readFields(entry, details);
    return {
      ...result,
      // An unreadable value must never count as verified.
      verification: VERIFICATIONS.includes(result.verification) ? result.verification : 'Pending',
      schedule: readAvailability(entry.schedule, schedule),
    };
  };
  const sampleIds = new Set(sample.map((doctor) => doctor.id));
  const registered = readList<{ id: string } & Entry>(
    saved.filter((entry) => !sampleIds.has(String(entry.id))),
    'doc',
    (entry) => hasText(entry, ['id', 'name', 'email', 'specialty', 'licenseNumber']),
    [],
  );
  return [
    ...sample.map((doctor) => {
      const entry = saved.find((item) => item.id === doctor.id);
      return entry ? read(entry, doctor) : doctor;
    }),
    ...registered.map((entry) => read(entry, newDoctor(entry.id, {}))),
  ];
}

const isMoment = (value: unknown): boolean =>
  typeof value === 'string' && !Number.isNaN(new Date(value).getTime());

/** Every person has exactly one account. A status that cannot be read never counts as active. */
function readAccounts(value: unknown, people: ClinicBase): Account[] {
  const saved = new Map(
    (Array.isArray(value) ? value : []).filter(isEntry).map((entry) => [entry.id, entry]),
  );
  return createAccounts(people).map((account) => {
    const entry = saved.get(account.id);
    if (!entry) return account;
    return {
      id: account.id,
      status: entry.status === 'Active' ? 'Active' : 'Suspended',
      registeredAt: isMoment(entry.registeredAt) ? text(entry.registeredAt) : account.registeredAt,
      lastLoginAt: isMoment(entry.lastLoginAt) ? text(entry.lastLoginAt) : '',
    };
  });
}

const isDocumentKind = (value: unknown): boolean => DOCUMENTS.some(({ kind }) => kind === value);
const isDocument = (value: unknown): value is DoctorDocument =>
  isEntry(value) && isDocumentKind(value.kind) && hasText(value, ['fileName', 'fileId']);
/** The readable items of a saved list, or the fallback when nothing was saved yet. */
const listOf = <T>(value: unknown, isValid: (item: unknown) => boolean, fallback: T[]): T[] =>
  Array.isArray(value) ? (value.filter(isValid) as T[]) : fallback;

function readApplications(value: unknown, people: ClinicBase): DoctorApplication[] {
  const saved: unknown[] = Array.isArray(value) ? value : [];
  return createApplications(people).map((application) => {
    const entry = saved.find((item) => isEntry(item) && item.id === application.id);
    if (!isEntry(entry) || !isMoment(entry.submittedAt)) return application;
    const { details, documents, requested, checks } = application;
    return {
      ...readFields(entry, application),
      stage:
        entry.stage === 'New' || entry.stage === 'Changes Requested' ? entry.stage : 'Under Review',
      details: readFields(entry.details, details),
      // Data saved before sign-up asked for files has no details, and only samples had documents.
      documents: isEntry(entry.details)
        ? listOf(entry.documents, isDocument, documents)
        : documents,
      requested: listOf(entry.requested, isDocumentKind, requested),
      checks: listOf(entry.checks, (id) => CHECKS.some((check) => check.id === id), checks),
    };
  });
}

const ADMIN_TOPICS = ['verification', 'user', 'security', 'platform'];

/** The Admin part. Data saved before the Admin Dashboard existed gets a log made from what is there. */
function withSavedAdminData(people: ClinicBase, saved: Entry): ClinicState {
  const accounts = readAccounts(saved.accounts, people);
  const applications = readApplications(saved.applications, people);
  return {
    ...people,
    accounts,
    applications,
    audit: Array.isArray(saved.audit)
      ? readList<AuditEntry>(
          saved.audit,
          'log',
          (entry) =>
            hasText(entry, ['id', 'detail', 'actorId', 'userId']) &&
            isMoment(entry.at) &&
            Object.keys(AUDIT_KINDS).includes(String(entry.kind)),
          [],
        )
      : createAudit(people, accounts, applications),
    adminNotices: Array.isArray(saved.adminNotices)
      ? readList<AdminNotice>(
          saved.adminNotices,
          'anote',
          (entry) =>
            hasText(entry, ['id', 'title', 'text', 'userId']) &&
            isMoment(entry.createdAt) &&
            typeof entry.read === 'boolean' &&
            ADMIN_TOPICS.includes(String(entry.topic)),
          [],
        )
      : createAdminNotices(people, accounts, applications),
  };
}

/** Reads saved data; anything missing or damaged falls back to the sample data. */
export function parseClinic(raw: string | null): ClinicState {
  const sample = createSampleClinic();
  const saved = readEntry(raw);
  if (!saved) return sample;

  const patients = readList(
    saved.patients,
    'pat',
    (entry) =>
      hasText(entry, ['id', 'pid', 'name', 'displayName', 'gender', 'dateOfBirth']) &&
      hasText(entry, ['bloodGroup', 'phone', 'email', 'address']) &&
      isTextList(entry.savedDoctorIds),
    sample.patients,
  );
  const doctors = readDoctors(saved.doctors, sample.doctors);
  const patientIds = new Set(patients.map((patient) => patient.id));
  const doctorIds = new Set(doctors.map((doctor) => doctor.id));
  // Everybody who can sign in must exist, so without them the saved data was unreadable.
  if (!patientIds.has(PATIENT_ARHAM)) return sample;
  const knownPatient = (item: { patientId: string }) => patientIds.has(item.patientId);
  const knownPeople = (item: { patientId: string; doctorId: string }) =>
    knownPatient(item) && doctorIds.has(item.doctorId);

  const people: ClinicBase = {
    sampleDay: typeof saved.sampleDay === 'string' ? saved.sampleDay : '',
    doctors,
    patients,
    appointments: readList(
      saved.appointments,
      'appointment',
      (entry) =>
        hasText(entry, ['id', 'patientId', 'doctorId', 'type', 'reason']) &&
        hasText(entry, ['createdAt', 'acceptedAt']) &&
        DATE_KEY.test(String(entry.date)) &&
        TIME.test(String(entry.time)) &&
        (entry.fee === null || typeof entry.fee === 'number') &&
        typeof entry.hiddenForPatient === 'boolean' &&
        VISIT_STATUSES.includes(String(entry.status)),
      sample.appointments,
    ).filter(knownPeople),
    records: readList(
      saved.records,
      'rec',
      (entry) =>
        hasText(entry, ['id', 'patientId', 'title', 'provider', 'category', 'description']) &&
        hasText(entry, ['uploadedAt', 'fileName', 'summary']) &&
        DATE_KEY.test(String(entry.recordDate)) &&
        typeof entry.sizeBytes === 'number' &&
        typeof entry.uploaded === 'boolean' &&
        FILE_TYPES.includes(entry.fileType as FileType) &&
        RECORD_STATUSES.includes(entry.status as RecordStatus) &&
        isTextList(entry.findings),
      sample.records,
    ).filter(knownPatient),
    // A damaged list must not bring back permissions the patient may have revoked.
    shares: readList<RecordShare>(
      saved.shares,
      'share',
      (entry) =>
        hasText(entry, ['id', 'patientId', 'doctorId', 'permission', 'createdAt']) &&
        DATE_KEY.test(String(entry.expiresAt)) &&
        isTextList(entry.recordIds) &&
        (entry.status === 'Active' || entry.status === 'Revoked'),
      [],
    ).filter(knownPeople),
    requests: readList<RecordRequest>(
      saved.requests, // not there in data saved before record requests existed
      'request',
      (entry) =>
        hasText(entry, ['id', 'patientId', 'doctorId', 'detail', 'reason', 'appointmentId']) &&
        hasText(entry, ['reply', 'createdAt']) &&
        isTextList(entry.categories) &&
        REQUEST_STATUSES.includes(String(entry.status)),
      [],
    ).filter(knownPeople),
    history: readList(
      saved.history,
      'history',
      (entry) =>
        hasText(entry, ['id', 'patientId', 'title', 'detail', 'verifiedBy', 'updatedAt']) &&
        HISTORY_KINDS.includes(entry.kind as HistoryKind),
      sample.history,
    ).filter(knownPatient),
    careNotes: readList(
      saved.careNotes,
      'care',
      (entry) =>
        hasText(entry, ['id', 'patientId', 'doctorId', 'summary']) &&
        CARE_STATES.includes(entry.status as CareState) &&
        isTextList(entry.conditions),
      sample.careNotes,
    ).filter(knownPeople),
    notices: readList(
      saved.notices,
      'notice',
      (entry) => hasText(entry, ['id', 'userId', 'topic', 'text', 'createdAt']),
      sample.notices,
    ),
    activity: readList(
      saved.activity,
      'act',
      (entry) => hasText(entry, ['id', 'doctorId', 'kind', 'title', 'detail', 'at']),
      sample.activity,
    ),
  };
  return withSavedAdminData(people, saved);
}

/* ---- Data saved by earlier versions ---- */

const RENAMED_CATEGORIES: Record<string, string> = {
  Radiology: 'Reports',
  Discharge: 'Discharge Summaries',
};
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const noon = (key: string): string => new Date(`${key}T12:00:00`).toISOString();

/** Takes over what the demo patient had saved: records, appointments, shares and profile. */
function withOldPatientData(sample: ClinicState, old: Entry): ClinicState {
  const patientId = PATIENT_ARHAM;
  const others = <T extends { patientId: string }>(list: T[]): T[] =>
    list.filter((item) => item.patientId !== patientId);
  const known = new Map(sample.records.map((record) => [record.id, record]));
  const mine = <T extends { patientId: string }>(list: T[]): T[] =>
    list.filter((item) => item.patientId === patientId);

  const records = readList<{ id: string } & Entry>(
    old.records,
    'rec',
    (entry) =>
      hasText(entry, ['id', 'title', 'provider', 'date', 'category', 'summary']) &&
      FILE_TYPES.includes(entry.fileType as FileType) &&
      recordDateKey(String(entry.date)) !== '',
    [],
  ).map<MedicalRecord>((entry) => {
    const recordDate = recordDateKey(text(entry.date));
    const sampled = known.get(entry.id);
    return {
      id: entry.id,
      patientId,
      title: text(entry.title),
      provider: text(entry.provider),
      category: RENAMED_CATEGORIES[text(entry.category)] ?? text(entry.category),
      recordDate,
      // Earlier versions did not keep the moment of the upload; the record date is the best guess.
      uploadedAt: sampled?.uploadedAt ?? noon(recordDate),
      description: '',
      fileType: entry.fileType as FileType,
      fileName: sampled?.fileName ?? text(entry.title),
      sizeBytes: sampled?.sizeBytes ?? 0,
      status: RECORD_STATUSES.includes(entry.status as RecordStatus)
        ? (entry.status as RecordStatus)
        : 'Not Processed',
      summary: text(entry.summary),
      findings: isTextList(entry.findings) ? entry.findings : [],
      uploaded: entry.uploaded === true || entry.provider === 'Uploaded by you',
    };
  });
  const appointments = readList<{ id: string } & Entry>(
    old.appointments,
    'appointment',
    (entry) =>
      hasText(entry, ['id', 'doctorId']) &&
      DATE_KEY.test(String(entry.date)) &&
      TIME.test(String(entry.time)),
    [],
  ).map<Appointment>((entry) => ({
    id: entry.id,
    patientId,
    doctorId: text(entry.doctorId),
    date: text(entry.date),
    time: text(entry.time),
    type: 'Consultation',
    reason: sample.appointments.find((item) => item.id === entry.id)?.reason ?? '',
    fee: typeof entry.fee === 'number' ? entry.fee : null,
    status: entry.status === 'Cancelled' ? 'Cancelled' : 'Confirmed',
    createdAt: noon(text(entry.date)),
    acceptedAt: noon(text(entry.date)), // bookings used to be confirmed at once
    hiddenForPatient: false,
  }));
  const shares = readList<{ id: string } & Entry>(
    old.shares,
    'share',
    (entry) =>
      hasText(entry, ['id', 'doctorId', 'expiresAt', 'createdAt']) && isTextList(entry.recordIds),
    [],
  ).map<RecordShare>((entry) => ({
    id: entry.id,
    patientId,
    doctorId: text(entry.doctorId),
    recordIds: entry.recordIds as string[],
    permission: entry.permission === 'View and Download' ? 'View and Download' : 'View Only',
    expiresAt: text(entry.expiresAt),
    createdAt: text(entry.createdAt),
    status: entry.status === 'Active' ? 'Active' : 'Revoked',
  }));
  const profile = isEntry(old.profile) ? old.profile : {};
  return {
    ...sample,
    patients: sample.patients.map<ClinicPatient>((patient) =>
      patient.id === patientId
        ? {
            ...readFields(profile, patient),
            id: patientId,
            name: text(profile.fullName) || patient.name,
            savedDoctorIds: isTextList(old.savedDoctorIds) ? old.savedDoctorIds : [],
          }
        : patient,
    ),
    records: [
      ...(Array.isArray(old.records) ? records : mine(sample.records)),
      ...others(sample.records),
    ],
    appointments: [
      ...(Array.isArray(old.appointments) ? appointments : mine(sample.appointments)),
      ...others(sample.appointments),
    ],
    shares: [
      ...(Array.isArray(old.shares) ? shares : mine(sample.shares)),
      ...others(sample.shares),
    ],
  };
}

/** Takes over the profile and schedule the demo doctor had saved. */
function withOldDoctorData(sample: ClinicState, old: Entry): ClinicState {
  const profile = isEntry(old.profile) ? old.profile : {};
  const doctorId = 'doc-7';
  return {
    ...sample,
    doctors: sample.doctors.map((doctor) => {
      if (doctor.id !== doctorId) return doctor;
      const { schedule, verification, ...details } = doctor;
      return {
        ...readFields(profile, details),
        id: doctorId,
        name: text(profile.fullName) || doctor.name,
        specialty: text(profile.specialization) || doctor.specialty,
        experience: Number.parseInt(text(profile.experience), 10) || doctor.experience,
        verification,
        schedule: readAvailability(old.availability, schedule),
      };
    }),
  };
}

export function loadClinic(): ClinicState {
  const raw = readRaw(CLINIC_KEY);
  if (raw) return refreshSampleVisits(parseClinic(raw));
  let clinic = createSampleClinic();
  const oldPatient = readEntry(OLD_PATIENT_KEYS.map(readRaw).find(Boolean) ?? null);
  if (oldPatient) clinic = withOldPatientData(clinic, oldPatient);
  const oldDoctor = readEntry(readRaw(DOCTOR_STORAGE_KEY));
  if (oldDoctor?.profile) clinic = withOldDoctorData(clinic, oldDoctor);
  return withAdminData(clinic);
}

/** Call once the shared data is stored, so a later reset does not bring the old copies back. */
export function removeOldData(): void {
  try {
    OLD_PATIENT_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    /* storage blocked: there is nothing to remove */
  }
}
