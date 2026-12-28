import type {
  Appointment,
  AppointmentStatus,
  AuditKind,
  ClinicState,
  VisitType,
} from '../../types/clinic';
import { isPastSlot, statusOf } from '../../utils/careStatus';
import { dateKeyFromToday, todayKey } from '../../utils/dates';
import { createId } from '../../utils/id';
import { closedReason, formatDay, slotTaken, slotsOn } from '../../utils/schedule';
import { isAssociated } from './access';
import { isDoctorListed } from './accounts';
import { getClinic, updateClinic } from './clinicStore';
import { nameOfDoctor, nameOfPatient, withActivity, withAudit, withNotice } from './events';

/**
 * Everything that can happen to an appointment. Each function takes the signed-in person's id, checks
 * the current data, and returns an error message or null.
 */

const MAX_REASON = 300;
/** Patients can book up to a year ahead. */
export const LAST_BOOKING_DAY = (): string => dateKeyFromToday(365);

const ofDoctor = (state: ClinicState, doctorId: string): Appointment[] =>
  state.appointments.filter((item) => item.doctorId === doctorId);
const when = (item: Pick<Appointment, 'date' | 'time'>): string =>
  `${formatDay(item.date)} at ${item.time}`;

const change = (state: ClinicState, id: string, changes: Partial<Appointment>): ClinicState => ({
  ...state,
  appointments: state.appointments.map((item) => (item.id === id ? { ...item, ...changes } : item)),
});

/** Patients can book a doctor who was verified by an Admin and whose account is not suspended. */
export function requestAppointment(
  patientId: string,
  request: { doctorId: string; date: string; time: string; reason: string },
): string | null {
  const { doctorId, date, time } = request;
  const reason = request.reason.trim();
  const state = getClinic();
  const doctor = state.doctors.find((item) => item.id === doctorId);
  if (!state.patients.some((item) => item.id === patientId)) return 'Sign in as a patient first.';
  if (!doctor || !isDoctorListed(state, doctor)) return 'This doctor cannot be booked.';
  if (!date || !time) return 'Choose a date and an available time.';
  if (!reason) return 'Enter the reason for your appointment.';
  if (reason.length > MAX_REASON) return `Keep the reason under ${MAX_REASON} characters.`;
  if (isPastSlot(date, time)) return 'That time has already passed. Choose a later slot.';
  if (date > LAST_BOOKING_DAY()) return 'Choose a date within the next year.';

  const open = state.appointments.filter(
    (item) =>
      item.patientId === patientId &&
      item.date === date &&
      ['Requested', 'Confirmed'].includes(statusOf(item)),
  );
  if (open.some((item) => item.doctorId === doctorId)) {
    return `You already have an appointment or an open request with ${doctor.name} on this day.`;
  }
  const other = open.find((item) => item.time === time);
  if (other) {
    return `You already have an appointment with ${nameOfDoctor(state, other.doctorId)} at this time. Choose another slot.`;
  }
  const visits = ofDoctor(state, doctorId);
  if (closedReason(doctor.schedule, date)) {
    return `${doctor.name} is not available on that date. Choose another date.`;
  }
  if (!slotsOn(doctor.schedule, visits, date).some((slot) => slot.time === time && slot.free)) {
    return 'This time slot is already taken. Choose another slot.';
  }

  const appointment: Appointment = {
    id: createId('appointment'),
    patientId,
    doctorId,
    date,
    time,
    type: 'Consultation',
    reason,
    fee: doctor.fee,
    status: 'Requested',
    createdAt: new Date().toISOString(),
    acceptedAt: '',
    hiddenForPatient: false,
  };
  const name = nameOfPatient(state, patientId);
  updateClinic((current) => {
    let next: ClinicState = { ...current, appointments: [appointment, ...current.appointments] };
    next = withNotice(
      next,
      patientId,
      'appointment',
      `Appointment requested with ${doctor.name} for ${when(appointment)}.`,
    );
    next = withNotice(
      next,
      doctorId,
      'appointment',
      `${name} requested an appointment for ${when(appointment)}.`,
    );
    next = withAudit(
      next,
      'appointment-requested',
      `${name} requested an appointment with ${doctor.name}.`,
      patientId,
      doctorId,
    );
    return withActivity(next, doctorId, 'appointment', 'Appointment requested', `by ${name}`);
  });
  return null;
}

/** Finds an appointment only if it belongs to this doctor. */
function ownVisit(doctorId: string, id: string): Appointment | null {
  return ofDoctor(getClinic(), doctorId).find((item) => item.id === id) ?? null;
}
const NOT_YOURS = 'This appointment does not exist or is assigned to another doctor.';

/** Accepting is what makes the patient one of this doctor's patients. */
export function acceptAppointment(doctorId: string, id: string): string | null {
  const visit = ownVisit(doctorId, id);
  if (!visit) return NOT_YOURS;
  if (statusOf(visit) !== 'Requested') return 'This request can no longer be answered.';
  if (slotTaken(ofDoctor(getClinic(), doctorId), visit.date, visit.time, id)) {
    return 'You already have an appointment at this time. Reschedule or reject the request.';
  }
  updateClinic((state) =>
    confirmed(change(state, id, accepted(visit)), visit, 'accepted', 'was accepted'),
  );
  return null;
}

const accepted = (visit: Appointment): Partial<Appointment> => ({
  status: 'Confirmed',
  acceptedAt: visit.acceptedAt || new Date().toISOString(),
});

/** Tells both sides about a confirmed appointment. */
function confirmed(
  state: ClinicState,
  visit: Appointment,
  verb: 'accepted' | 'booked' | 'rescheduled',
  text: string,
): ClinicState {
  const { doctorId, patientId } = visit;
  const name = nameOfPatient(state, patientId);
  let next = withActivity(state, doctorId, 'appointment', `Appointment ${verb}`, `for ${name}`);
  next = withAudit(
    next,
    verb === 'rescheduled' ? 'appointment-moved' : 'appointment-accepted',
    `${nameOfDoctor(state, doctorId)} ${verb} an appointment with ${name}.`,
    doctorId,
    patientId,
  );
  if (!isAssociated(getClinic(), doctorId, patientId)) {
    next = withActivity(next, doctorId, 'patient', 'New patient', name);
  }
  next = withNotice(
    next,
    doctorId,
    'appointment',
    `Appointment with ${name} confirmed for ${when(visit)}.`,
  );
  return withNotice(
    next,
    patientId,
    'appointment',
    `Your appointment with ${nameOfDoctor(state, doctorId)} for ${when(visit)} ${text}.`,
  );
}

type DoctorChange = Extract<AppointmentStatus, 'Rejected' | 'Cancelled' | 'Completed' | 'No-show'>;
/** Which shown statuses a doctor may move from. Everything else is final. */
const ALLOWED_FROM: Record<DoctorChange, string[]> = {
  Rejected: ['Requested', 'Expired'],
  Cancelled: ['Confirmed'],
  Completed: ['Confirmed'],
  'No-show': ['Completed'],
};

const AUDIT_KIND: Record<DoctorChange, AuditKind> = {
  Rejected: 'appointment-rejected',
  Cancelled: 'appointment-cancelled',
  Completed: 'appointment-completed',
  'No-show': 'appointment-completed',
};

export function setAppointmentStatus(
  doctorId: string,
  id: string,
  status: DoctorChange,
): string | null {
  const visit = ownVisit(doctorId, id);
  if (!visit) return NOT_YOURS;
  if (!ALLOWED_FROM[status].includes(statusOf(visit))) {
    return `An appointment that is ${statusOf(visit).toLowerCase()} cannot be changed to ${status.toLowerCase()}.`;
  }
  if (status === 'Completed' && visit.date > todayKey()) {
    return 'This appointment is still to come. You can complete it on the day of the visit.';
  }
  const label = status === 'No-show' ? 'marked as no-show' : status.toLowerCase();
  updateClinic((state) =>
    withNotice(
      withActivity(
        withAudit(
          change(state, id, { status }), // acceptedAt stays: the patient remains their patient
          AUDIT_KIND[status],
          `${nameOfDoctor(state, doctorId)}: appointment with ${nameOfPatient(state, visit.patientId)} ${label}.`,
          doctorId,
          visit.patientId,
        ),
        doctorId,
        'appointment',
        `Appointment ${label}`,
        `for ${nameOfPatient(state, visit.patientId)}`,
      ),
      visit.patientId,
      'appointment',
      `Your appointment with ${nameOfDoctor(state, doctorId)} for ${when(visit)} was ${label}.`,
    ),
  );
  return null;
}

/** True when the patient already has another open or confirmed visit on this slot, with any doctor. */
const patientIsBusy = (patientId: string, date: string, time: string, ignoreId?: string): boolean =>
  getClinic().appointments.some(
    (item) =>
      item.id !== ignoreId &&
      item.patientId === patientId &&
      item.date === date &&
      item.time === time &&
      ['Requested', 'Confirmed'].includes(statusOf(item)),
  );
const PATIENT_BUSY = 'This patient already has an appointment at that time.';

/** Why the doctor cannot place a visit on this slot, or null when they can. */
function slotProblem(doctorId: string, date: string, time: string, ignoreId?: string) {
  const state = getClinic();
  const doctor = state.doctors.find((item) => item.id === doctorId);
  if (!doctor || !date || !time) return 'Choose a date and an available time.';
  const closed = closedReason(doctor.schedule, date);
  if (closed) return closed;
  return slotsOn(doctor.schedule, ofDoctor(state, doctorId), date, ignoreId).some(
    (slot) => slot.time === time && slot.free,
  )
    ? null
    : 'That time is no longer available. Choose another slot.';
}

/** A visit the doctor plans for someone who is already their patient. */
export function bookForPatient(
  doctorId: string,
  booking: { patientId: string; date: string; time: string; type: VisitType; reason: string },
): string | null {
  const state = getClinic();
  const reason = booking.reason.trim();
  if (!isAssociated(state, doctorId, booking.patientId)) return 'Choose one of your patients.';
  if (!reason) return 'Enter the reason for the appointment.';
  if (reason.length > MAX_REASON) return `Keep the reason under ${MAX_REASON} characters.`;
  const problem = slotProblem(doctorId, booking.date, booking.time);
  if (problem) return problem;
  if (patientIsBusy(booking.patientId, booking.date, booking.time)) return PATIENT_BUSY;
  const now = new Date().toISOString();
  const visit: Appointment = {
    ...booking,
    id: createId('appointment'),
    doctorId,
    reason,
    fee: state.doctors.find((item) => item.id === doctorId)?.fee ?? null,
    status: 'Confirmed',
    createdAt: now,
    acceptedAt: now,
    hiddenForPatient: false,
  };
  updateClinic((current) =>
    confirmed(
      { ...current, appointments: [visit, ...current.appointments] },
      visit,
      'booked',
      'was booked by the doctor',
    ),
  );
  return null;
}

/** Moves an open or confirmed visit. Choosing a new time for a request also accepts it. */
export function rescheduleAppointment(
  doctorId: string,
  id: string,
  date: string,
  time: string,
): string | null {
  const visit = ownVisit(doctorId, id);
  if (!visit) return NOT_YOURS;
  if (!['Requested', 'Confirmed'].includes(statusOf(visit))) {
    return 'This appointment can no longer be moved.';
  }
  const problem = slotProblem(doctorId, date, time, id);
  if (problem) return problem;
  if (patientIsBusy(visit.patientId, date, time, id)) return PATIENT_BUSY;
  const moved = { ...visit, date, time };
  updateClinic((state) =>
    confirmed(
      change(state, id, { ...accepted(visit), date, time }),
      moved,
      'rescheduled',
      'was given this new time by the doctor',
    ),
  );
  return null;
}

/** A patient can take back a request or cancel a confirmed appointment. */
export function cancelByPatient(patientId: string, id: string): string | null {
  const visit = getClinic().appointments.find(
    (item) => item.id === id && item.patientId === patientId,
  );
  if (!visit) return 'This appointment no longer exists.';
  if (!['Requested', 'Confirmed'].includes(statusOf(visit))) {
    return 'This appointment can no longer be cancelled.';
  }
  updateClinic((state) => {
    const name = nameOfPatient(state, patientId);
    let next = change(state, id, { status: 'Cancelled' });
    next = withNotice(
      next,
      patientId,
      'appointment',
      `Appointment with ${nameOfDoctor(state, visit.doctorId)} was cancelled.`,
    );
    next = withNotice(
      next,
      visit.doctorId,
      'appointment',
      `${name} cancelled the appointment for ${when(visit)}.`,
    );
    next = withAudit(
      next,
      'appointment-cancelled',
      `${name} cancelled an appointment with ${nameOfDoctor(state, visit.doctorId)}.`,
      patientId,
      visit.doctorId,
    );
    return withActivity(next, visit.doctorId, 'appointment', 'Appointment cancelled', `by ${name}`);
  });
  return null;
}
