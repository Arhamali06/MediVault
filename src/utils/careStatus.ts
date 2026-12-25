import type { Appointment, SharedAccess } from '../types/patient';
import { dateKeyFromToday, fromDateKey, todayKey } from './dates';

/**
 * The single definition of "upcoming", "past", "active" and "expired", so every page and counter
 * agrees with the others.
 */

/** Minutes after midnight for a slot such as "02:00 PM". */
function slotMinutes(time: string): number {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(time.trim());
  if (!match) return 0;
  const hours = (Number(match[1]) % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  return hours * 60 + Number(match[2]);
}

function startsAt(date: string, time: string): number {
  const start = fromDateKey(date);
  start.setMinutes(slotMinutes(time));
  return start.getTime();
}

export const isPastSlot = (date: string, time: string): boolean =>
  startsAt(date, time) <= Date.now();

export const isUpcoming = (item: Appointment): boolean =>
  item.status === 'Confirmed' && !isPastSlot(item.date, item.time);

export const isPastAppointment = (item: Appointment): boolean =>
  item.status === 'Confirmed' && isPastSlot(item.date, item.time);

export const bySoonest = (a: Appointment, b: Appointment): number =>
  startsAt(a.date, a.time) - startsAt(b.date, b.time);

/** First date a doctor can be booked, from labels such as "Today", "Tomorrow" or "In 2 Days". */
export function earliestBookingDate(availability: string): string {
  if (/^tomorrow$/i.test(availability)) return dateKeyFromToday(1);
  const days = /^in (\d+) days?$/i.exec(availability);
  return dateKeyFromToday(days ? Number(days[1]) : 0);
}

/** A share stays usable through its expiry date. */
export const isShareActive = (share: SharedAccess): boolean =>
  share.status === 'Active' && share.expiresAt >= todayKey();

export const isShareExpired = (share: SharedAccess): boolean =>
  share.status === 'Active' && share.expiresAt < todayKey();
