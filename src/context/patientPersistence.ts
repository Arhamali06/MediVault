import { PATIENT_ARHAM } from '../data/clinicSeed';
import type { PatientPreferences } from '../types/patient';
import { readEntry, readFields, readRaw } from './persistence';

export const PATIENT_STORAGE_KEY = 'medivault-preferences';

const DEFAULT_PATIENT_PREFERENCES: PatientPreferences = {
  appointmentReminders: true,
  accessActivity: true,
  assistantAccess: true,
  emergencyName: '',
  emergencyPhone: '',
};

/** Every patient has their own; the first demo patient keeps the key of earlier versions. */
export const patientKey = (patientId: string): string =>
  patientId === PATIENT_ARHAM ? PATIENT_STORAGE_KEY : `${PATIENT_STORAGE_KEY}-${patientId}`;

/** Reads saved preferences; anything missing or damaged falls back to the defaults. */
export const loadPatientPreferences = (patientId: string): PatientPreferences =>
  readFields(readEntry(readRaw(patientKey(patientId))), DEFAULT_PATIENT_PREFERENCES);
