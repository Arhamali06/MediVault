/** Unique id that stays unique across page reloads and browser tabs. */
export function createId(prefix: string): string {
  // randomUUID only exists on https/localhost, so fall back when testing over a local network address.
  if (typeof crypto.randomUUID === 'function') return `${prefix}-${crypto.randomUUID()}`;
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return `${prefix}-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}
