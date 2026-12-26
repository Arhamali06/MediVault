import { DEFAULT_PREFERENCES, DOCTOR_AHMED } from '../data/clinicSeed';
import type { DoctorPreferences, DoctorState } from '../types/doctor';
import {
  DOCTOR_STORAGE_KEY,
  hasText,
  isTextList,
  readEntry,
  readFields,
  readList,
  readRaw,
} from './persistence';

export const DOCTOR_THEME_KEY = 'medivault-doctor-theme';

/** Where one doctor's own preferences and chat are kept. */
export const doctorKey = (doctorId: string): string =>
  doctorId === DOCTOR_AHMED ? DOCTOR_STORAGE_KEY : `${DOCTOR_STORAGE_KEY}-${doctorId}`;

/** Reads saved data; anything missing or damaged falls back to the defaults. */
export function parseDoctorState(raw: string | null): DoctorState {
  const saved = readEntry(raw);
  return {
    preferences: readFields<DoctorPreferences>(saved?.preferences, DEFAULT_PREFERENCES),
    messages: readList(
      // Chats of earlier versions could quote records without the patient's permission: drop them.
      saved?.patients ? [] : saved?.messages,
      'msg',
      (entry) =>
        hasText(entry, ['id', 'from', 'text', 'at']) &&
        (entry.bullets === undefined || isTextList(entry.bullets)),
      [],
    ),
  };
}

export const loadDoctorState = (doctorId: string): DoctorState =>
  parseDoctorState(readRaw(doctorKey(doctorId)));

export const loadDoctorTheme = (): 'light' | 'dark' =>
  readRaw(DOCTOR_THEME_KEY) === 'dark' ? 'dark' : 'light';
