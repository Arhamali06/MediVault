import type { User } from '../../types/auth';
import { readJson, writeJson } from '../../utils/storage';

/**
 * Mock-only: the sign-in details of people who registered in this browser, and the new password of a
 * demo account that changed it. They have their own
 * storage key, so the dashboards (which read the clinic data) never see them. Passwords are stored as
 * a salted PBKDF2 hash. That is still no real protection, because the check runs in the browser.
 * Supabase Auth replaces this file.
 */
export const CREDENTIALS_KEY = 'medivault-credentials';
const ITERATIONS = 210000;

export interface Credential {
  /** Id of the person in the shared clinic data. */
  profileId: string;
  role: User['role'];
  /** Lower case. */
  email: string;
  salt: string;
  hash: string;
}

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

/** Browsers offer hashing only on https and localhost. */
export const canHash = (): boolean => Boolean(globalThis.crypto?.subtle);

async function hashOf(password: string, salt: string): Promise<string> {
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', text.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: text.encode(salt), iterations: ITERATIONS },
    key,
    256,
  );
  return toHex(new Uint8Array(bits));
}

export async function hashPassword(password: string): Promise<Pick<Credential, 'salt' | 'hash'>> {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, hash: await hashOf(password, salt) };
}

export const matchesPassword = async (
  { salt, hash }: Credential,
  password: string,
): Promise<boolean> => canHash() && (await hashOf(password, salt)) === hash;

const FIELDS = ['profileId', 'role', 'email', 'salt', 'hash'] as const;

export function loadCredentials(): Credential[] {
  const saved = readJson<unknown>('local', CREDENTIALS_KEY, []);
  if (!Array.isArray(saved)) return [];
  return (saved as Partial<Credential>[]).filter(
    (item): item is Credential =>
      Boolean(item) &&
      FIELDS.every((key) => typeof item[key] === 'string') &&
      ['patient', 'doctor', 'admin'].includes(String(item.role)),
  );
}

/** Replaces an older entry with the same email. Returns false when the browser refused to store it. */
export function saveCredential(credential: Credential): boolean {
  const others = loadCredentials().filter((item) => item.email !== credential.email);
  writeJson('local', CREDENTIALS_KEY, [...others, credential]);
  return loadCredentials().some((item) => item.hash === credential.hash);
}
