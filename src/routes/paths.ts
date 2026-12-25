import type { Role } from '../types/auth';

/** Public / authentication screens. */
export const AUTH_ROUTES = {
  login: '/login',
  signup: '/signup',
  signupPatient: '/signup/patient',
  signupDoctor: '/signup/doctor',
  forgotPassword: '/forgot-password',
  doctorPending: '/doctor/pending',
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

/** Doctor Dashboard. (`/doctor/pending` is a public sign-up screen, see AUTH_ROUTES.) */
export const DOCTOR_BASE = '/doctor';
export const DOCTOR_ROUTES = {
  home: DOCTOR_BASE,
  appointments: `${DOCTOR_BASE}/appointments`,
  patients: `${DOCTOR_BASE}/patients`,
  records: `${DOCTOR_BASE}/records`,
  assistant: `${DOCTOR_BASE}/assistant`,
  settings: `${DOCTOR_BASE}/settings`,
} as const;

/**
 * Where each role lands after signing in. Roles without an entry have no dashboard yet.
 * Add `admin` here (and in config/roles.ts) when that dashboard is built.
 */
export const ROLE_HOME: Partial<Record<Role, string>> = {
  patient: PATIENT_ROUTES.home,
  doctor: DOCTOR_ROUTES.home,
};

/** Router state the guard hands to Login: the page the visitor originally asked for. */
export interface LoginRedirectState {
  from?: string;
}

/** The page to open after signing in: the one asked for if it belongs to this role, else home. */
export function pathAfterLogin(role: Role, state: unknown): string | undefined {
  const home = ROLE_HOME[role];
  const from = (state as LoginRedirectState | null)?.from;
  return home && typeof from === 'string' && from.startsWith(`${home}/`) ? from : home;
}
