export type Theme = 'light' | 'dark';

/** One choice for the sign-in screens and all three dashboards. */
export const THEME_KEY = 'medivault-theme';
/** Earlier versions kept a separate choice for these dashboards. */
const OLD_KEYS = ['medivault-doctor-theme', 'medivault-admin-theme'];

export const toTheme = (value: string | null): Theme => (value === 'dark' ? 'dark' : 'light');

export function loadTheme(): Theme {
  try {
    const saved = [THEME_KEY, ...OLD_KEYS].map((key) => localStorage.getItem(key));
    return toTheme(saved.find((value) => value !== null) ?? null);
  } catch {
    return 'light';
  }
}

/** The colors are in styles/patient/global.css (dashboards) and styles/auth/tokens.css. */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
    OLD_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    /* storage blocked: the theme still applies until the page is closed */
  }
}
