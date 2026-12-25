import { DOCTORS, INITIAL_RECORDS, type FileType, type RecordStatus } from '../data/mockData';
import type { Appointment, PatientProfile, PersistedState, SharedAccess } from '../types/patient';
import { createId } from '../utils/id';

export const STORAGE_KEY = 'medivault-state';
export const THEME_KEY = 'medivault-theme';
const LEGACY_STORAGE_KEY = 'medivault-demo-state';

const DEFAULT_PROFILE: PatientProfile = {
  fullName: 'Arham Ali',
  displayName: '',
  email: 'arham@example.com',
  phone: '+92 300 0000000',
  dateOfBirth: '2000-03-14',
  gender: 'Male',
  bloodGroup: 'B+',
  address: 'Gujrat, Punjab, Pakistan',
};

const DOCTOR_SEED = (id: string) => {
  const doctor = DOCTORS.find((item) => item.id === id)!;
  return {
    doctorId: doctor.id,
    doctorName: doctor.name,
    specialty: doctor.specialty,
    hospital: doctor.hospital,
  };
};

const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-1',
    ...DOCTOR_SEED('doc-2'),
    date: '2026-12-18',
    time: '11:30 AM',
    fee: 3000,
    status: 'Confirmed',
  },
  {
    id: 'apt-2',
    ...DOCTOR_SEED('doc-1'),
    date: '2026-12-22',
    time: '04:00 PM',
    fee: 2000,
    status: 'Confirmed',
  },
  {
    id: 'apt-3',
    ...DOCTOR_SEED('doc-2'),
    date: '2026-11-12',
    time: '10:00 AM',
    fee: 3000,
    status: 'Confirmed',
  },
  {
    id: 'apt-4',
    ...DOCTOR_SEED('doc-4'),
    date: '2026-12-13',
    time: '10:00 AM',
    fee: 2500,
    status: 'Cancelled',
  },
];

const INITIAL_SHARES: SharedAccess[] = [
  {
    id: 'share-1',
    ...DOCTOR_SEED('doc-1'),
    recordIds: ['rec-1', 'rec-2'],
    permission: 'View Only',
    expiresAt: '2027-01-10',
    createdAt: '2026-12-10',
    status: 'Active',
  },
  {
    id: 'share-2',
    ...DOCTOR_SEED('doc-2'),
    recordIds: ['rec-1'],
    permission: 'View and Download',
    expiresAt: '2027-02-05',
    createdAt: '2026-12-05',
    status: 'Active',
  },
  {
    id: 'share-3',
    ...DOCTOR_SEED('doc-4'),
    recordIds: ['rec-3'],
    permission: 'View Only',
    expiresAt: '2027-01-01',
    createdAt: '2026-12-01',
    status: 'Active',
  },
];

const FILE_TYPES: readonly FileType[] = ['PDF', 'JPG', 'PNG', 'XLS'];
const RECORD_STATUSES: readonly RecordStatus[] = [
  'Processed',
  'Processing',
  'Failed',
  'Not Processed',
];
const RENAMED_CATEGORIES: Record<string, string> = {
  Radiology: 'Reports',
  Discharge: 'Discharge Summaries',
};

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

function readProfile(value: unknown): PatientProfile {
  const profile = { ...DEFAULT_PROFILE };
  if (!isEntry(value)) return profile;
  (Object.keys(profile) as (keyof PatientProfile)[]).forEach((key) => {
    const saved = value[key];
    if (typeof saved === 'string') profile[key] = saved;
  });
  return profile;
}

/** Reads saved data; anything missing or damaged falls back to the sample data. */
export function parseState(raw: string | null): PersistedState {
  let saved: Entry = {};
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (isEntry(parsed)) saved = parsed;
  } catch (error) {
    console.error('Unable to read saved MediVault data.', error);
  }
  const visit = ['id', 'doctorId', 'doctorName', 'specialty', 'hospital'];
  return {
    records: readList(
      saved.records,
      'rec',
      (entry) =>
        hasText(entry, ['id', 'title', 'provider', 'date', 'category', 'summary']) &&
        FILE_TYPES.includes(entry.fileType as FileType) &&
        RECORD_STATUSES.includes(entry.status as RecordStatus) &&
        isTextList(entry.findings),
      INITIAL_RECORDS,
    ).map((record) => ({
      ...record,
      category: RENAMED_CATEGORIES[record.category] ?? record.category,
      uploaded: record.uploaded === true || record.provider === 'Uploaded by you',
    })),
    appointments: readList(
      saved.appointments,
      'appointment',
      (entry) =>
        hasText(entry, [...visit, 'date', 'time']) &&
        (entry.fee === null || typeof entry.fee === 'number') &&
        (entry.status === 'Confirmed' || entry.status === 'Cancelled'),
      INITIAL_APPOINTMENTS,
    ),
    shares: readList(
      saved.shares,
      'share',
      (entry) =>
        hasText(entry, [...visit, 'permission', 'expiresAt', 'createdAt']) &&
        isTextList(entry.recordIds) &&
        (entry.status === 'Active' || entry.status === 'Revoked'),
      INITIAL_SHARES,
    ),
    profile: readProfile(saved.profile),
    notifications: readList(
      saved.notifications,
      'notification',
      (entry) => hasText(entry, ['id', 'text', 'createdAt']),
      [],
    ),
    savedDoctorIds: isTextList(saved.savedDoctorIds) ? saved.savedDoctorIds : [],
  };
}

export function loadState(): PersistedState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
  } catch {
    /* storage blocked: start from the sample data */
  }
  return parseState(raw);
}

export function loadTheme(): 'light' | 'dark' {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}
