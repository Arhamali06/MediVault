import type { Appointment, Availability, TimeRange } from '../types/clinic';
import { VISIT_MINUTES, bySoonest, isPastSlot, isUpcoming, statusOf } from './careStatus';
import { dateKeyFromToday, fromDateKey, todayKey } from './dates';

/** Calendar rules, shared by both dashboards and the appointment service. */

export {
  VISIT_MINUTES,
  bySoonest as byTime,
  isOpenRequest,
  isUpcoming as isUpcomingVisit,
  statusOf,
} from './careStatus';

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

export const visitRange = (visit: Appointment): string => {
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

/** Age in years, or '–' when the date of birth is not filled in. */
export function ageOf(dateOfBirth: string): number | string {
  if (!dateOfBirth) return '–';
  const born = fromDateKey(dateOfBirth);
  const now = new Date();
  const hadBirthday =
    now.getMonth() > born.getMonth() ||
    (now.getMonth() === born.getMonth() && now.getDate() >= born.getDate());
  return now.getFullYear() - born.getFullYear() - (hadBirthday ? 0 : 1);
}

/** Date key of the patient's last completed visit ('' = none). */
export const lastVisitOf = (patientId: string, visits: Appointment[]): string =>
  visits
    .filter((visit) => visit.patientId === patientId && statusOf(visit) === 'Completed')
    .reduce((latest, visit) => (visit.date > latest ? visit.date : latest), '');

export const nextVisitOf = (patientId: string, visits: Appointment[]): Appointment | undefined =>
  visits.filter((visit) => visit.patientId === patientId && isUpcoming(visit)).sort(bySoonest)[0];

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
  visits: Appointment[],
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

/** Statuses that keep a time slot occupied. An open request holds its slot until it is answered. */
const HOLDS_SLOT = ['Requested', 'Confirmed', 'Completed'];

/** Pass the appointments of one doctor. */
export const slotTaken = (
  visits: Appointment[],
  date: string,
  time: string,
  ignoreId?: string,
): boolean =>
  visits.some(
    (visit) =>
      visit.id !== ignoreId &&
      visit.date === date &&
      visit.time === time &&
      HOLDS_SLOT.includes(statusOf(visit)),
  );

/** First day with a free slot in the next two months ('' if there is none). */
export function firstOpenDay(availability: Availability, visits: Appointment[]): string {
  for (let day = 0; day < 60; day += 1) {
    const key = dateKeyFromToday(day);
    if (slotsOn(availability, visits, key).some((slot) => slot.free)) return key;
  }
  return '';
}

/** "Today", "Tomorrow", "In 3 Days" or "Fully booked", for the doctor list. */
export function availabilityLabel(availability: Availability, visits: Appointment[]): string {
  const day = firstOpenDay(availability, visits);
  if (!day) return 'Fully booked';
  const days = Math.round((fromDateKey(day).getTime() - fromDateKey(todayKey()).getTime()) / 864e5);
  return days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} Days`;
}
