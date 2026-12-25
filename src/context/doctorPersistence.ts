import {
  DEFAULT_PREFERENCES,
  DEFAULT_PROFILE,
  createAvailability,
  createSampleState,
  refreshSampleVisits,
} from '../data/doctorSeed';
import type {
  Availability,
  DaySchedule,
  DoctorPreferences,
  DoctorProfile,
  DoctorState,
  TimeRange,
} from '../types/doctor';
import { hasText, isEntry, isTextList, readList } from './persistence';

export const DOCTOR_STORAGE_KEY = 'medivault-doctor-state';
export const DOCTOR_THEME_KEY = 'medivault-doctor-theme';

const VISIT_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected', 'No-show'];
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2} (AM|PM)$/;

/** Copies the known keys of `defaults` that `value` holds with the same type. */
function readFields<T extends object>(value: unknown, defaults: T): T {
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

function readAvailability(value: unknown): Availability {
  const defaults = createAvailability();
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

/** Reads saved data; anything missing or damaged falls back to the sample data. */
export function parseDoctorState(raw: string | null): DoctorState {
  const sample = createSampleState();
  if (!raw) return sample;
  let saved: unknown;
  try {
    saved = JSON.parse(raw);
  } catch (error) {
    console.error('Unable to read saved MediVault doctor data.', error);
  }
  if (!isEntry(saved)) return sample;

  const patients = readList(
    saved.patients,
    'pat',
    (entry) =>
      hasText(entry, [
        'id',
        'pid',
        'name',
        'gender',
        'phone',
        'email',
        'city',
        'status',
        'summary',
        'lastVisit',
        'registeredOn',
      ]) &&
      DATE_KEY.test(String(entry.dateOfBirth)) &&
      isTextList(entry.conditions),
    sample.patients,
  );
  // Patients cannot be deleted, so an empty list means the saved data was unreadable.
  if (!patients.length) return sample;
  // An entry about a patient who is no longer readable would have nothing to show.
  const known = new Set(patients.map((patient) => patient.id));
  const ofKnownPatient = (item: { patientId: string }) => known.has(item.patientId);
  return {
    sampleDay: typeof saved.sampleDay === 'string' ? saved.sampleDay : '',
    patients,
    visits: readList(
      saved.visits,
      'visit',
      (entry) =>
        hasText(entry, ['id', 'patientId', 'type']) &&
        DATE_KEY.test(String(entry.date)) &&
        TIME.test(String(entry.time)) &&
        VISIT_STATUSES.includes(String(entry.status)),
      sample.visits,
    ).filter(ofKnownPatient),
    records: readList(
      saved.records,
      'prec',
      (entry) =>
        hasText(entry, ['id', 'patientId', 'category', 'title', 'summary']) &&
        DATE_KEY.test(String(entry.date)) &&
        typeof entry.sizeMb === 'number' &&
        isTextList(entry.findings),
      sample.records,
    ).filter(ofKnownPatient),
    shares: readList(
      saved.shares,
      'dshare',
      (entry) =>
        hasText(entry, ['id', 'patientId', 'doctorName', 'specialty', 'permission']) &&
        DATE_KEY.test(String(entry.sharedOn)),
      sample.shares,
    ).filter(ofKnownPatient),
    activity: readList(
      saved.activity,
      'act',
      (entry) => hasText(entry, ['id', 'kind', 'title', 'detail', 'at']),
      sample.activity,
    ),
    notifications: readList(
      saved.notifications,
      'dnote',
      (entry) => hasText(entry, ['id', 'text', 'createdAt']),
      sample.notifications,
    ),
    availability: readAvailability(saved.availability),
    profile: readFields<DoctorProfile>(saved.profile, DEFAULT_PROFILE),
    preferences: readFields<DoctorPreferences>(saved.preferences, DEFAULT_PREFERENCES),
    messages: readList(
      saved.messages,
      'msg',
      (entry) =>
        hasText(entry, ['id', 'from', 'text', 'at']) &&
        (entry.bullets === undefined || isTextList(entry.bullets)),
      [],
    ),
  };
}

export function loadDoctorState(): DoctorState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(DOCTOR_STORAGE_KEY);
  } catch {
    /* storage blocked: start from the sample data */
  }
  return refreshSampleVisits(parseDoctorState(raw));
}

export function loadDoctorTheme(): 'light' | 'dark' {
  try {
    return localStorage.getItem(DOCTOR_THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}
