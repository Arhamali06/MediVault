import type { IconName } from '../components/patient/icons/iconNames';
import { DOCTOR_ROUTES } from '../routes/paths';

export interface DoctorRoute {
  path: string;
  label: string;
  icon: IconName;
  /** Class added to the app shell so each page can scope its own styles. */
  pageClass: string;
  /** Header title. Pages without one show their title in the hero banner instead. */
  title?: string;
  subtitle?: string;
}

export const DOCTOR_MENU: DoctorRoute[] = [
  { path: DOCTOR_ROUTES.home, label: 'Overview', icon: 'grid', pageClass: 'doc-overview' },
  {
    path: DOCTOR_ROUTES.appointments,
    label: 'Appointments',
    icon: 'cal',
    pageClass: 'doc-appointments',
    title: 'Appointments',
    subtitle: 'Manage appointment requests and your schedule.',
  },
  { path: DOCTOR_ROUTES.patients, label: 'My Patients', icon: 'users', pageClass: 'doc-patients' },
  {
    path: DOCTOR_ROUTES.records,
    label: 'Patient Records',
    icon: 'folder',
    pageClass: 'doc-records',
  },
  { path: DOCTOR_ROUTES.assistant, label: 'AI Assistant', icon: 'bot', pageClass: 'doc-assistant' },
];

export const DOCTOR_ACCOUNT: DoctorRoute[] = [
  {
    path: DOCTOR_ROUTES.settings,
    label: 'Account Settings',
    icon: 'gear',
    pageClass: 'doc-settings',
    title: 'Settings',
    subtitle: 'Manage your profile, professional details and account settings.',
  },
];

export const ALL_DOCTOR_ROUTES: DoctorRoute[] = [...DOCTOR_MENU, ...DOCTOR_ACCOUNT];
