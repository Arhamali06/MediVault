import type { IconName } from '../components/patient/icons/iconNames';
import { PATIENT_ROUTES } from '../routes/paths';

export interface AppRoute {
  path: string;
  label: string;
  icon: IconName;
  searchPlaceholder: string;
  /** Class added to the app shell so each page can scope its own styles. */
  pageClass: string;
  subtitle?: string;
  /** Optional bold lead-in shown before the subtitle. */
  lead?: string;
}

const DEFAULT_SEARCH = 'Search doctors, records...';

export const MENU_ROUTES: AppRoute[] = [
  {
    path: PATIENT_ROUTES.home,
    label: 'Overview',
    icon: 'grid',
    searchPlaceholder: DEFAULT_SEARCH,
    pageClass: 'page-overview',
  },
  {
    path: PATIENT_ROUTES.records,
    label: 'My Medical Records',
    icon: 'file',
    searchPlaceholder: 'Search by title, hospital, or date...',
    pageClass: 'page-records',
  },
  {
    path: PATIENT_ROUTES.history,
    label: 'Medical History',
    icon: 'shield',
    searchPlaceholder: DEFAULT_SEARCH,
    pageClass: 'page-history',
  },
  {
    path: PATIENT_ROUTES.doctors,
    label: 'Find Doctors',
    icon: 'user',
    searchPlaceholder: 'Search doctors, specialization...',
    pageClass: 'page-doctors',
    subtitle: 'Find and book appointments with the best doctors near you.',
  },
  {
    path: PATIENT_ROUTES.appointments,
    label: 'Appointments',
    icon: 'cal',
    searchPlaceholder: DEFAULT_SEARCH,
    pageClass: 'page-appointments',
    subtitle: 'Manage your appointments and book new ones with trusted doctors.',
  },
  {
    path: PATIENT_ROUTES.shared,
    label: 'Shared Records',
    icon: 'share',
    searchPlaceholder: 'Search shared records...',
    pageClass: 'page-shared',
  },
  {
    path: PATIENT_ROUTES.assistant,
    label: 'AI Medical Assistant',
    icon: 'spark',
    searchPlaceholder: DEFAULT_SEARCH,
    pageClass: 'page-assistant',
    lead: 'Your personal healthcare assistant',
    subtitle: ' — ask anything about your medical records, health or treatments.',
  },
];

export const ACCOUNT_ROUTES: AppRoute[] = [
  {
    path: PATIENT_ROUTES.settings,
    label: 'Settings',
    icon: 'gear',
    searchPlaceholder: DEFAULT_SEARCH,
    pageClass: 'page-settings',
    subtitle: 'Manage your profile, preferences and account settings.',
  },
];

export const ALL_ROUTES: AppRoute[] = [...MENU_ROUTES, ...ACCOUNT_ROUTES];
