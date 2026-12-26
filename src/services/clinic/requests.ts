import { CATEGORIES } from '../../data/mockData';
import type { ClinicState, RecordRequest } from '../../types/clinic';
import { requestStatusOf, statusOf } from '../../utils/careStatus';
import { createId } from '../../utils/id';
import { formatDay } from '../../utils/schedule';
import { isAssociated } from './access';
import { getClinic, updateClinic } from './clinicStore';
import { nameOfDoctor, nameOfPatient, withActivity, withAudit, withNotice } from './events';

/**
 * A doctor can ask a patient for records. A request never gives access and never tells the doctor
 * which records exist: only the patient's own share (see records.ts) lets the doctor open something.
 */

export const MAX_REQUEST_TEXT = 300;
export const HISTORY_CATEGORY = 'Medical History';
/** What a doctor can ask for. */
export const REQUEST_CATEGORIES: readonly string[] = [...CATEGORIES, HISTORY_CATEGORY];

export interface RequestDraft {
  patientId: string;
  /** Kinds of records; the doctor cannot name a record of the patient. */
  categories: string[];
  detail: string;
  reason: string;
  /** Upcoming appointment the records are needed for; '' = none in particular. */
  appointmentId: string;
}

const change = (state: ClinicState, id: string, changes: Partial<RecordRequest>): ClinicState => ({
  ...state,
  requests: state.requests.map((item) => (item.id === id ? { ...item, ...changes } : item)),
});

/** The request while it can still be answered or withdrawn. */
export const findOpenRequest = (
  state: ClinicState,
  id: string,
  belongs: (request: RecordRequest) => boolean,
): RecordRequest | null =>
  state.requests.find(
    (item) =>
      item.id === id && belongs(item) && requestStatusOf(item, state.appointments) === 'Pending',
  ) ?? null;

export const REQUEST_CLOSED = 'This request is no longer open.';

export function askForRecords(doctorId: string, draft: RequestDraft): string | null {
  const { patientId, appointmentId } = draft;
  const state = getClinic();
  const categories = REQUEST_CATEGORIES.filter((item) => draft.categories.includes(item));
  const detail = draft.detail.trim();
  const reason = draft.reason.trim();
  if (!isAssociated(state, doctorId, patientId)) {
    return 'You can ask for records after you have accepted an appointment with this patient.';
  }
  if (!categories.length) return 'Choose at least one type of record.';
  if (!reason) return 'Enter the reason, so the patient knows why you need the records.';
  if (reason.length > MAX_REQUEST_TEXT || detail.length > MAX_REQUEST_TEXT) {
    return `Keep each text under ${MAX_REQUEST_TEXT} characters.`;
  }
  const visit = state.appointments.find(
    (item) =>
      item.id === appointmentId && item.doctorId === doctorId && item.patientId === patientId,
  );
  if (appointmentId && (!visit || statusOf(visit) !== 'Confirmed')) {
    return 'Choose an upcoming appointment with this patient.';
  }
  const waiting = state.requests.some(
    (item) =>
      item.doctorId === doctorId &&
      item.patientId === patientId &&
      requestStatusOf(item, state.appointments) === 'Pending',
  );
  if (waiting) return 'This patient has not answered your last request yet.';

  const request: RecordRequest = {
    id: createId('request'),
    patientId,
    doctorId,
    categories,
    detail,
    reason,
    appointmentId,
    status: 'Pending',
    reply: '',
    createdAt: new Date().toISOString(),
  };
  updateClinic((current) =>
    withActivity(
      withNotice(
        withAudit(
          { ...current, requests: [request, ...current.requests] },
          'access-requested',
          `${nameOfDoctor(current, doctorId)} asked ${nameOfPatient(current, patientId)} for medical records.`,
          doctorId,
          patientId,
        ),
        patientId,
        'record',
        `${nameOfDoctor(current, doctorId)} asks you to share medical records${
          visit ? ` before ${formatDay(visit.date)}` : ''
        }.`,
        request.id,
      ),
      doctorId,
      'access',
      'Records requested',
      `from ${nameOfPatient(current, patientId)}`,
    ),
  );
  return null;
}

/** The doctor takes a request back. */
export function cancelRecordRequest(doctorId: string, id: string): string | null {
  const request = findOpenRequest(getClinic(), id, (item) => item.doctorId === doctorId);
  if (!request) return REQUEST_CLOSED;
  updateClinic((state) =>
    withNotice(
      change(state, id, { status: 'Cancelled' }),
      request.patientId,
      'record',
      `${nameOfDoctor(state, doctorId)} withdrew the request for medical records.`,
      id,
    ),
  );
  return null;
}

/** Declining does not touch the appointment. */
export function declineRecordRequest(
  patientId: string,
  id: string,
  message: string,
): string | null {
  const reply = message.trim();
  const request = findOpenRequest(getClinic(), id, (item) => item.patientId === patientId);
  if (!request) return REQUEST_CLOSED;
  if (reply.length > MAX_REQUEST_TEXT) {
    return `Keep the message under ${MAX_REQUEST_TEXT} characters.`;
  }
  updateClinic((state) => {
    const name = nameOfPatient(state, patientId);
    return withActivity(
      withNotice(
        withAudit(
          change(state, id, { status: 'Declined', reply }),
          'access-declined',
          `${name} declined a request from ${nameOfDoctor(state, request.doctorId)}.`,
          patientId,
          request.doctorId,
        ),
        request.doctorId,
        'record',
        `${name} declined your request for medical records.`,
        id,
      ),
      request.doctorId,
      'access',
      'Record request declined',
      `by ${name}`,
    );
  });
  return null;
}

/** Closes a request in the same change that shares the records. */
export const withRequestShared = (state: ClinicState, id: string): ClinicState =>
  change(state, id, { status: 'Shared' });
