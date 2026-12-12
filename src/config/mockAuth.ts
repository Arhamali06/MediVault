import type { User } from '../types/auth';

/**
 * TEMPORARY mock authentication settings.
 *
 * MediVault does not have a backend yet, so sign-in is checked against the single hardcoded Patient
 * account below. This file is the ONLY place the credentials live. It is imported by
 * services/auth/mockAuthService.ts and nowhere else, so removing it is part of the Supabase swap.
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

/** Simulated network latency (ms) so loading states are visible. Set to 0 to disable. */
export const MOCK_AUTH_DELAYS_MS = {
  signIn: 900,
  register: 1100,
  passwordReset: 1000,
  statusCheck: 800,
} as const;
