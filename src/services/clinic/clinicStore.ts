import { useSyncExternalStore } from 'react';
import {
  CLINIC_KEY,
  loadClinic,
  parseClinic,
  readRaw,
  removeOldData,
} from '../../context/persistence';
import type { ClinicState } from '../../types/clinic';

/**
 * The one copy of the shared data, kept in localStorage. Stand-in for a server: nothing here is real
 * protection, because whoever uses the browser can read its storage. With a backend, the functions in
 * this folder become API calls and the server repeats every check.
 */
let state: ClinicState | null = null;
let lastRaw: string | null = null;
let saved = true;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function save(next: ClinicState): void {
  state = next;
  try {
    const raw = JSON.stringify(next);
    localStorage.setItem(CLINIC_KEY, raw);
    lastRaw = raw;
    saved = true;
  } catch (error) {
    if (saved) console.error('Unable to save MediVault data to local storage.', error);
    saved = false;
  }
}

function first(): ClinicState {
  save(loadClinic());
  if (saved) removeOldData();
  return state!;
}

/**
 * The current data, including what another tab has just saved. Every action and permission check
 * starts here, never from what a page was showing.
 */
export function getClinic(): ClinicState {
  if (!state) return first();
  if (saved) {
    const raw = readRaw(CLINIC_KEY);
    if (raw !== lastRaw) {
      if (raw === null) first();
      else {
        lastRaw = raw;
        state = parseClinic(raw);
      }
      emit();
    }
  }
  return state;
}

/** Applies a change to the current data. Returning the same object means "nothing to change". */
export function updateClinic(change: (current: ClinicState) => ClinicState): void {
  const current = getClinic();
  const next = change(current);
  if (next === current) return;
  save(next);
  emit();
}

/** False when the browser refused to store the last change. */
export const isClinicSaved = (): boolean => saved;

window.addEventListener('storage', (event) => {
  if (state && (event.key === CLINIC_KEY || event.key === null)) getClinic();
});

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The shared data for a component; re-renders it on every change. */
export const useClinic = (): ClinicState => useSyncExternalStore(subscribe, () => state ?? first());
