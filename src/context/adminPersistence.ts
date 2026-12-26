import type { User } from '../types/auth';
import type { AdminPreferences, AdminState } from '../types/admin';
import { readEntry, readFields, readRaw } from './persistence';

export const ADMIN_STORAGE_KEY = 'medivault-admin-state';
export const ADMIN_THEME_KEY = 'medivault-admin-theme';

export const ROWS_PER_PAGE = [10, 20, 50];

export const DEFAULT_ADMIN_PREFERENCES: AdminPreferences = {
  verificationAlerts: true,
  userAlerts: true,
  securityAlerts: true,
  platformUpdates: true,
  autoSignOut: false,
  compactMenu: false,
  rowsPerPage: 10,
};

/** Reads saved data; anything missing or damaged falls back to the defaults. */
export function parseAdminState(raw: string | null, user: User): AdminState {
  const saved = readEntry(raw);
  const preferences = readFields(saved?.preferences, DEFAULT_ADMIN_PREFERENCES);
  const profile = readFields(saved?.profile, {
    name: user.fullName,
    email: user.email,
    phone: user.phone,
    photo: '',
  });
  return {
    profile: { ...profile, name: profile.name.trim() || user.fullName },
    preferences: {
      ...preferences,
      rowsPerPage: ROWS_PER_PAGE.includes(preferences.rowsPerPage) ? preferences.rowsPerPage : 10,
    },
  };
}

export const loadAdminState = (user: User): AdminState =>
  parseAdminState(readRaw(ADMIN_STORAGE_KEY), user);

export const loadAdminTheme = (): 'light' | 'dark' =>
  readRaw(ADMIN_THEME_KEY) === 'dark' ? 'dark' : 'light';
