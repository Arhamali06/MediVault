import type { Availability, DoctorPatient, TimeRange, Visit, VisitStatus } from '../types/doctor';
import { isPastSlot } from './careStatus';
import { dateKeyFromToday, fromDateKey, todayKey } from './dates';

/** Calendar rules of the doctor dashboard, shared by every page and dialog. */

export const VISIT_MINUTES = 30;

/** Minutes after midnight -> "09:30 AM". */
export function formatTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const twelve = hours % 12 || 12;
  return `${String(twelve).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')} ${hours % 24 < 12 ? 'AM' : 'PM'}`;
}

/** "09:30 AM" -> minutes after midnight. */
export function parseTime(time: string): number {
  const [clock, half] = time.split(' ');
  const [hours, minutes] = clock.split(':').map(Number);
  return (hours % 12) * 60 + minutes + (half === 'PM' ? 720 : 0);
}

export const formatRange = (range: TimeRange): string =>
  `${formatTime(range.from)} – ${formatTime(range.to)}`;

export const visitRange = (visit: Visit): string => {
  const from = parseTime(visit.time);
  return formatRange({ from, to: from + VISIT_MINUTES });
};

/** "Dec 15, 2026" */
export const formatDay = (key: string): string =>
  key
    ? fromDateKey(key).toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      })
    : '-';

export function formatAgo(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

export function ageOf(dateOfBirth: string): number {
  const born = fromDateKey(dateOfBirth);
  const now = new Date();
  const hadBirthday =
    now.getMonth() > born.getMonth() ||
    (now.getMonth() === born.getMonth() && now.getDate() >= born.getDate());
  return now.getFullYear() - born.getFullYear() - (hadBirthday ? 0 : 1);
}

export const byTime = (a: Visit, b: Visit): number =>
  a.date.localeCompare(b.date) || parseTime(a.time) - parseTime(b.time);

/** Status to show: a confirmed visit is completed once its time has passed; an unanswered request expires. */
export function statusOf(visit: Visit): VisitStatus | 'Expired' {
  if (visit.status === 'Confirmed') {
    const end = formatTime(parseTime(visit.time) + VISIT_MINUTES);
    return isPastSlot(visit.date, end) ? 'Completed' : 'Confirmed';
  }
  if (visit.status === 'Pending' && isPastSlot(visit.date, visit.time)) return 'Expired';
  return visit.status;
}

export const isUpcomingVisit = (visit: Visit): boolean => statusOf(visit) === 'Confirmed';
export const isOpenRequest = (visit: Visit): boolean => statusOf(visit) === 'Pending';

export function lastVisitOf(patient: DoctorPatient, visits: Visit[]): string {
  return visits
    .filter((visit) => visit.patientId === patient.id && statusOf(visit) === 'Completed')
    .reduce((latest, visit) => (visit.date > latest ? visit.date : latest), patient.lastVisit);
}

export const nextVisitOf = (patientId: string, visits: Visit[]): Visit | undefined =>
  visits.filter((visit) => visit.patientId === patientId && isUpcomingVisit(visit)).sort(byTime)[0];

/** Why the doctor cannot be booked on a day, or '' when the day is open. */
export function closedReason(availability: Availability, date: string): string {
  const { vacation, unavailableOn, week } = availability;
  if (date < todayKey()) return 'Choose today or a later date.';
  if (date === unavailableOn) return 'You are marked as unavailable on this day.';
  if (vacation.enabled && date >= vacation.from && date <= vacation.to) {
    return 'Vacation mode covers this day.';
  }
  const day = week[(fromDateKey(date).getDay() + 6) % 7];
  if (!day.enabled || !day.slots.length) return `${day.day} is an off day in your schedule.`;
  return '';
}

export interface OpenSlot {
  time: string;
  free: boolean;
}

/** Every slot of a day, marked free or not (past, or taken by a visit other than `ignoreId`). */
export function slotsOn(
  availability: Availability,
  visits: Visit[],
  date: string,
  ignoreId?: string,
): OpenSlot[] {
  if (!date || closedReason(availability, date)) return [];
  const { slots } = availability.week[(fromDateKey(date).getDay() + 6) % 7];
  const result: OpenSlot[] = [];
  for (const range of slots) {
    for (let at = range.from; at + VISIT_MINUTES <= range.to; at += VISIT_MINUTES) {
      const time = formatTime(at);
      result.push({
        time,
        free: !isPastSlot(date, time) && !slotTaken(visits, date, time, ignoreId),
      });
    }
  }
  return result;
}

export const slotTaken = (
  visits: Visit[],
  date: string,
  time: string,
  ignoreId?: string,
): boolean =>
  visits.some(
    (visit) =>
      visit.id !== ignoreId &&
      visit.date === date &&
      visit.time === time &&
      (visit.status === 'Confirmed' || visit.status === 'Completed'),
  );

/** First day with a free slot in the next two months ('' if there is none). */
export function firstOpenDay(availability: Availability, visits: Visit[]): string {
  for (let day = 0; day < 60; day += 1) {
    const key = dateKeyFromToday(day);
    if (slotsOn(availability, visits, key).some((slot) => slot.free)) return key;
  }
  return '';
}
