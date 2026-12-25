import type { User } from '../types/auth';

/**
 * TEMPORARY mock authentication settings.
 *
 * MediVault does not have a backend yet, so sign-in is checked against the two hardcoded demo
 * accounts below (one Patient, one Doctor). This file is the ONLY place the credentials live, and only
 * services/auth/mockAuthService.ts imports it, so removing it is part of the Supabase swap.
 *
 * Never put real credentials here; anything in this file ships to the browser.
 */
export const MOCK_PATIENT_ACCOUNT = {
  email: 'patient@medivault.com',
  password: 'Patient@123',
  user: {
    id: 'mock-patient-001',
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
    role: 'doctor',
    status: 'active',
    fullName: 'Dr. Ahmed Khan', // matches the doctor dashboard's default profile name
    email: 'doctor@medivault.com',
    phone: '+92 300 1234567',
    createdAt: '2026-01-01T00:00:00.000Z',
  } satisfies User,
} as const;

/** Every account that can sign in. */
export const MOCK_ACCOUNTS = [MOCK_PATIENT_ACCOUNT, MOCK_DOCTOR_ACCOUNT] as const;

/** Simulated network latency (ms) so loading states are visible. Set to 0 to disable. */
export const MOCK_AUTH_DELAYS_MS = {
  signIn: 900,
  register: 1100,
  passwordReset: 1000,
  statusCheck: 800,
} as const;
