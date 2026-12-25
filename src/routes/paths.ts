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
 * Patient Dashboard. Everything lives under one prefix so the future Doctor / Admin dashboards can
 * own their own namespaces (`/doctor/...`, `/admin/...`) without colliding on names like
 * `/appointments`.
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

/**
 * Where each role lands after signing in. Roles without an entry have no dashboard yet.
 * Add `doctor` / `admin` here (and in config/roles.ts) when those dashboards are built.
 */
export const ROLE_HOME: Partial<Record<Role, string>> = {
  patient: PATIENT_ROUTES.home,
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
