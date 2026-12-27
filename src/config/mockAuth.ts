import type { User } from '../types/auth';
import { ADMIN_ID } from './roles';

/**
 * TEMPORARY mock authentication settings.
 *
 * MediVault does not have a backend yet, so sign-in is checked against the hardcoded demo
 * accounts below (two Patients, two Doctors, one Admin). This file is the ONLY place the credentials live, and only
 * services/auth/mockAuthService.ts imports it, so removing it is part of connecting a backend.
 *
 * Never put real credentials here; anything in this file ships to the browser.
 */
export const MOCK_PATIENT_ACCOUNT = {
  email: 'patient@medivault.com',
  password: 'Patient@123',
  user: {
    id: 'mock-patient-001',
    profileId: 'pat-arham',
    role: 'patient',
    status: 'active',
    fullName: 'Arham Ali', // matches the dashboard's default profile name
    email: 'patient@medivault.com',
    phone: '+92 300 0000000',
    createdAt: '2026-01-01T00:00:00.000Z',
  } satisfies User,
} as const;

export const MOCK_DOCTOR_ACCOUNT = {
  email: 'doctor@medivault.com',
  password: 'Doctor@123',
  user: {
    id: 'mock-doctor-001',
    profileId: 'doc-7',
    role: 'doctor',
    status: 'active',
    fullName: 'Dr. Ahmed Khan', // matches the doctor dashboard's default profile name
    email: 'doctor@medivault.com',
    phone: '+92 300 1234567',
    createdAt: '2026-01-01T00:00:00.000Z',
  } satisfies User,
} as const;

/** Second accounts, to see that patients and doctors only get their own data. */
export const MOCK_SECOND_PATIENT_ACCOUNT = {
  email: 'patient2@medivault.com',
  password: 'Patient@123',
  user: {
    id: 'mock-patient-002',
    profileId: 'pat-124',
    role: 'patient',
    status: 'active',
    fullName: 'Ayesha Khan',
    email: 'patient2@medivault.com',
    phone: '+92 300 0000001',
    createdAt: '2026-01-01T00:00:00.000Z',
  } satisfies User,
} as const;

export const MOCK_SECOND_DOCTOR_ACCOUNT = {
  email: 'doctor2@medivault.com',
  password: 'Doctor@123',
  user: {
    id: 'mock-doctor-002',
    profileId: 'doc-2',
    role: 'doctor',
    status: 'active',
    fullName: 'Dr. Sana Khan',
    email: 'doctor2@medivault.com',
    phone: '+92 300 2100102',
    createdAt: '2026-01-01T00:00:00.000Z',
  } satisfies User,
} as const;

/** The only administrator. It is created here: there is no sign-up for this role. */
export const MOCK_ADMIN_ACCOUNT = {
  email: 'admin@medivault.com',
  password: 'Admin@123',
  user: {
    id: 'mock-admin-001',
    profileId: ADMIN_ID,
    role: 'admin',
    status: 'active',
    fullName: 'Super Admin',
    email: 'admin@medivault.com',
    phone: '+92 300 0000009',
    createdAt: '2026-01-01T00:00:00.000Z',
  } satisfies User,
} as const;

/** Every account that can sign in. */
export const MOCK_ACCOUNTS = [
  MOCK_PATIENT_ACCOUNT,
  MOCK_DOCTOR_ACCOUNT,
  MOCK_SECOND_PATIENT_ACCOUNT,
  MOCK_SECOND_DOCTOR_ACCOUNT,
  MOCK_ADMIN_ACCOUNT,
] as const;

/** Simulated network latency (ms) so loading states are visible. Set to 0 to disable. */
export const MOCK_AUTH_DELAYS_MS = {
  signIn: 900,
  register: 1100,
  passwordReset: 1000,
  passwordChange: 600,
  statusCheck: 800,
} as const;
