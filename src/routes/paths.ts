import type { Role } from '../types/auth';

/** Public / authentication screens. */
export const AUTH_ROUTES = {
  login: '/login',
  signup: '/signup',
  signupPatient: '/signup/patient',
  signupDoctor: '/signup/doctor',
  forgotPassword: '/forgot-password',
  doctorPending: '/doctor/pending',
  doctorCorrection: '/doctor/documents',
} as const;

/**
 * Patient Dashboard. Everything lives under one prefix so every dashboard owns its own namespace
 * (`/patient/...`, `/doctor/...`) without colliding on names like `/appointments`.
 */
export const PATIENT_BASE = '/patient';
export const PATIENT_ROUTES = {
  home: PATIENT_BASE,
  records: `${PATIENT_BASE}/records`,
  history: `${PATIENT_BASE}/history`,
  doctors: `${PATIENT_BASE}/doctors`,
  appointments: `${PATIENT_BASE}/appointments`,
  shared: `${PATIENT_BASE}/shared`,
  assistant: `${PATIENT_BASE}/assistant`,
  settings: `${PATIENT_BASE}/settings`,
} as const;

/** Doctor Dashboard. (`/doctor/pending` and `/doctor/documents` are public screens, see AUTH_ROUTES.) */
export const DOCTOR_BASE = '/doctor';
export const DOCTOR_ROUTES = {
  home: DOCTOR_BASE,
  appointments: `${DOCTOR_BASE}/appointments`,
  patients: `${DOCTOR_BASE}/patients`,
  records: `${DOCTOR_BASE}/records`,
  assistant: `${DOCTOR_BASE}/assistant`,
  settings: `${DOCTOR_BASE}/settings`,
} as const;

/** Admin Dashboard. */
export const ADMIN_BASE = '/admin';
export const ADMIN_ROUTES = {
  home: ADMIN_BASE,
  users: `${ADMIN_BASE}/users`,
  doctors: `${ADMIN_BASE}/doctors`,
  patients: `${ADMIN_BASE}/patients`,
  appointments: `${ADMIN_BASE}/appointments`,
  activity: `${ADMIN_BASE}/activity`,
  notifications: `${ADMIN_BASE}/notifications`,
  analytics: `${ADMIN_BASE}/analytics`,
  settings: `${ADMIN_BASE}/settings`,
} as const;

/** Where each role lands after signing in. */
export const ROLE_HOME: Partial<Record<Role, string>> = {
  patient: PATIENT_ROUTES.home,
  doctor: DOCTOR_ROUTES.home,
  admin: ADMIN_ROUTES.home,
};

/** Router state the guard hands to Login: the page the visitor originally asked for. */
export interface LoginRedirectState {
  from?: string;
  /** Why the visitor was signed out, when an Admin suspended the account. */
  notice?: string;
}

/** The page to open after signing in: the one asked for if it belongs to this role, else home. */
export function pathAfterLogin(role: Role, state: unknown): string | undefined {
  const home = ROLE_HOME[role];
  const from = (state as LoginRedirectState | null)?.from;
  return home && typeof from === 'string' && from.startsWith(`${home}/`) ? from : home;
}
