import type { IconName } from '../components/patient/icons/iconNames';
import { ADMIN_ROUTES } from '../routes/paths';

export interface AdminRoute {
  path: string;
  label: string;
  icon: IconName;
  /** Class added to the app shell so each page can scope its own styles. */
  pageClass: string;
  /** Header title. The Overview shows its title in the banner instead. */
  title?: string;
  subtitle?: string;
}

const page = (
  path: string,
  label: string,
  icon: IconName,
  subtitle: string,
  title = label,
): AdminRoute => ({
  path,
  label,
  icon,
  title,
  subtitle,
  pageClass: `adm-${path.split('/').pop()}`,
});

export const ADMIN_MENU: AdminRoute[] = [
  { path: ADMIN_ROUTES.home, label: 'Overview', icon: 'grid', pageClass: 'adm-overview' },
  page(
    ADMIN_ROUTES.users,
    'User Management',
    'users',
    'Manage all registered users on MediVault platform.',
  ),
  page(
    ADMIN_ROUTES.doctors,
    'Doctor Management',
    'steth',
    'Verify credentials and manage doctor accounts.',
  ),
  page(
    ADMIN_ROUTES.patients,
    'Patient Management',
    'user',
    'Manage patient accounts. Medical data stays private.',
  ),
  page(
    ADMIN_ROUTES.appointments,
    'Appointments',
    'cal',
    'Monitor appointments across the platform.',
  ),
  page(
    ADMIN_ROUTES.activity,
    'System Activity',
    'pulse',
    'Audit log of what happened on the platform.',
  ),
  page(ADMIN_ROUTES.notifications, 'Notifications', 'bellp', 'Events that need your attention.'),
  page(
    ADMIN_ROUTES.analytics,
    'Analytics & Reports',
    'bars',
    'Trends, distributions and reports you can export.',
  ),
];

export const ADMIN_ACCOUNT: AdminRoute[] = [
  page(ADMIN_ROUTES.settings, 'Settings', 'gear', 'Manage your profile, security and preferences.'),
];

export const ALL_ADMIN_ROUTES: AdminRoute[] = [...ADMIN_MENU, ...ADMIN_ACCOUNT];
