type Store = 'local' | 'session';

const pick = (store: Store): Storage | null => {
  try {
    return store === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null; // storage blocked (private mode, etc.)
  }
};

export function readJson<T>(store: Store, key: string, fallback: T): T {
  try {
    const raw = pick(store)?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(store: Store, key: string, value: unknown): void {
  try {
    pick(store)?.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota / blocked storage */
  }
}

export function removeKey(store: Store, key: string): void {
  try {
    pick(store)?.removeItem(key);
  } catch {
    /* ignore */
  }
}
