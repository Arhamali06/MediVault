import type {
  Appointment,
  AppointmentStatus,
  RecordRequest,
  RecordRequestStatus,
  RecordShare,
} from '../types/clinic';
import { fromDateKey, todayKey } from './dates';

/**
 * The single definition of an appointment's status and of an active share, so every page and
 * counter of both dashboards agrees.
 */

export const VISIT_MINUTES = 30;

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

/** Status to show: a confirmed visit is completed once its time has passed; an unanswered request expires. */
export function statusOf(item: Appointment): AppointmentStatus | 'Expired' {
  const start = startsAt(item.date, item.time);
  if (item.status === 'Confirmed' && start + VISIT_MINUTES * 60000 <= Date.now()) {
    return 'Completed';
  }
  if (item.status === 'Requested' && start <= Date.now()) return 'Expired';
  return item.status;
}

export const isUpcoming = (item: Appointment): boolean => statusOf(item) === 'Confirmed';
export const isOpenRequest = (item: Appointment): boolean => statusOf(item) === 'Requested';
export const isPastAppointment = (item: Appointment): boolean => statusOf(item) === 'Completed';

type Slot = Pick<Appointment, 'date' | 'time'>;
export const bySoonest = (a: Slot, b: Slot): number =>
  startsAt(a.date, a.time) - startsAt(b.date, b.time);

/** An unanswered record request expires when its appointment is over or cancelled. */
export function requestStatusOf(
  request: RecordRequest,
  appointments: Appointment[],
): RecordRequestStatus | 'Expired' {
  if (request.status !== 'Pending' || !request.appointmentId) return request.status;
  const visit = appointments.find((item) => item.id === request.appointmentId);
  return visit && isUpcoming(visit) ? 'Pending' : 'Expired';
}

/** A share stays usable through its expiry date. */
export const isShareActive = (share: RecordShare): boolean =>
  share.status === 'Active' && share.expiresAt >= todayKey();

export const isShareExpired = (share: RecordShare): boolean =>
  share.status === 'Active' && share.expiresAt < todayKey();

/** Used in RecordShare.recordIds when the patient shares their medical history. */
export const MEDICAL_HISTORY = 'medical-history';

/** "2 medical records and medical history", for messages about a share. */
export function describeShared(ids: string[]): string {
  const count = ids.filter((id) => id !== MEDICAL_HISTORY).length;
  return [
    count > 0 && `${count} medical record${count === 1 ? '' : 's'}`,
    count < ids.length && 'medical history',
  ]
    .filter(Boolean)
    .join(' and ');
}
