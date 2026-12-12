import type { User } from '../../types/auth';
import { readJson, removeKey, writeJson } from '../../utils/storage';

const SESSION_KEY = 'medivault.session';
const REMEMBER_KEY = 'medivault.rememberedEmail';

/**
 * Mock-only session persistence. "Remember me" keeps the session in localStorage; otherwise it ends
 * with the browser tab. Supabase manages its own session storage, so this file goes away with the mock.
 */
export function saveSession(user: User, remember: boolean): void {
  clearSession();
  writeJson(remember ? 'local' : 'session', SESSION_KEY, user);
}

export const loadSession = (): User | null =>
  readJson<User | null>('session', SESSION_KEY, null) ?? readJson<User | null>('local', SESSION_KEY, null);

export function clearSession(): void {
  removeKey('session', SESSION_KEY);
  removeKey('local', SESSION_KEY);
}

export const getRememberedEmail = (): string => readJson<string>('local', REMEMBER_KEY, '');

export function setRememberedEmail(email: string | null): void {
  if (email) writeJson('local', REMEMBER_KEY, email);
  else removeKey('local', REMEMBER_KEY);
}
