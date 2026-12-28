import type { ClinicState, MedicalRecord, RecordShare, SharePermission } from '../../types/clinic';
import { MEDICAL_HISTORY, describeShared, isShareActive, statusOf } from '../../utils/careStatus';
import { todayKey } from '../../utils/dates';
import { deleteFile } from '../../utils/fileStore';
import { createId } from '../../utils/id';
import { formatDay } from '../../utils/schedule';
import { isAssociated } from './access';
import { getClinic, updateClinic } from './clinicStore';
import { nameOfDoctor, nameOfPatient, withActivity, withAudit, withNotice } from './events';
import { REQUEST_CLOSED, findOpenRequest, withRequestShared } from './requests';

/** A patient's own records and the permissions they give. Every function checks the owner. */

export type RecordDetails = Pick<
  MedicalRecord,
  'title' | 'provider' | 'category' | 'recordDate' | 'description'
>;

export function detailsProblem(details: Omit<RecordDetails, 'provider'>): string | null {
  if (!details.title.trim()) return 'Enter a title for the record.';
  if (!details.category) return 'Choose a category.';
  if (!details.recordDate || details.recordDate > todayKey()) {
    return 'Choose a record date that is not in the future.';
  }
  return null;
}

/** The upload moment is set here and by nothing else. */
export function addRecords(
  patientId: string,
  added: Omit<MedicalRecord, 'patientId' | 'uploadedAt'>[],
): void {
  const uploadedAt = new Date().toISOString();
  const records = added.map((record) => ({ ...record, patientId, uploadedAt }));
  updateClinic((state) =>
    withNotice(
      { ...state, records: [...records, ...state.records] },
      patientId,
      'record',
      `${records.length} medical record${records.length === 1 ? '' : 's'} uploaded.`,
    ),
  );
}

export function updateRecord(
  patientId: string,
  id: string,
  { title, provider, category, recordDate, description }: RecordDetails,
): string | null {
  const problem = detailsProblem({ title, category, recordDate, description });
  if (problem) return problem;
  const own = getClinic().records.some((item) => item.id === id && item.patientId === patientId);
  if (!own) return 'This record no longer exists.';
  // Only these fields: the upload date, file and owner cannot be edited.
  const details: RecordDetails = {
    title: title.trim(),
    provider: provider.trim(),
    category,
    recordDate,
    description: description.trim(),
  };
  updateClinic((state) => ({
    ...state,
    records: state.records.map((item) => (item.id === id ? { ...item, ...details } : item)),
  }));
  return null;
}

/** Takes records out of the shares that match; a share without records left disappears. */
const withoutRecords = (
  shares: RecordShare[],
  recordIds: string[],
  applies: (share: RecordShare) => boolean,
): RecordShare[] =>
  shares
    .map((share) =>
      applies(share)
        ? { ...share, recordIds: share.recordIds.filter((id) => !recordIds.includes(id)) }
        : share,
    )
    .filter((share) => share.recordIds.length > 0);

export function removeRecord(patientId: string, id: string): void {
  const record = getClinic().records.find((item) => item.id === id && item.patientId === patientId);
  if (!record) return;
  updateClinic((state) =>
    withNotice(
      {
        ...state,
        records: state.records.filter((item) => item.id !== id),
        shares: withoutRecords(state.shares, [id], () => true),
      },
      patientId,
      'record',
      `Medical record "${record.title}" was deleted.`,
    ),
  );
  if (record.uploaded) void deleteFile(id);
}

/* ---- Sharing ---- */

export interface ShareResult {
  /** Set when nothing was shared. */
  error: string | null;
  /** True when exactly these records were already shared and only the settings changed. */
  updated: boolean;
}

export function shareRecords(
  patientId: string,
  request: {
    doctorId: string;
    recordIds: string[];
    permission: SharePermission;
    expiresAt: string;
    /** Set when this answers a doctor's record request. */
    requestId?: string;
  },
): ShareResult {
  const { doctorId, permission, expiresAt, requestId } = request;
  const fail = (error: string): ShareResult => ({ error, updated: false });
  const state = getClinic();
  if (
    requestId &&
    !findOpenRequest(
      state,
      requestId,
      (item) => item.patientId === patientId && item.doctorId === doctorId,
    )
  ) {
    return fail(REQUEST_CLOSED);
  }
  const recordIds = [...new Set(request.recordIds)].filter((id) =>
    id === MEDICAL_HISTORY
      ? state.history.some((entry) => entry.patientId === patientId)
      : state.records.some((record) => record.id === id && record.patientId === patientId),
  );
  if (!isAssociated(state, doctorId, patientId)) {
    return fail('You can share records after this doctor has accepted an appointment with you.');
  }
  if (!recordIds.length) return fail('Select at least one record or your medical history.');
  if (!expiresAt || expiresAt <= todayKey()) return fail('Choose an expiry date after today.');

  const current = (share: RecordShare) =>
    share.patientId === patientId && share.doctorId === doctorId && isShareActive(share);
  const same = state.shares.find(
    (share) =>
      current(share) &&
      share.recordIds.length === recordIds.length &&
      recordIds.every((id) => share.recordIds.includes(id)),
  );
  const doctorName = nameOfDoctor(state, doctorId);
  const name = nameOfPatient(state, patientId);
  const answer = `${name} answered your request and shared ${describeShared(recordIds)} with you.`;
  updateClinic((data) => {
    const latest = withAudit(
      requestId ? withRequestShared(data, requestId) : data,
      'access-granted',
      `${name} gave ${doctorName} access to ${describeShared(recordIds)}.`,
      patientId,
      doctorId,
    );
    if (same) {
      const updated = withNotice(
        {
          ...latest,
          shares: latest.shares.map((share) =>
            share.id === same.id ? { ...share, permission, expiresAt } : share,
          ),
        },
        patientId,
        'record',
        `Sharing settings for ${doctorName} were updated.`,
      );
      return requestId ? withNotice(updated, doctorId, 'record', answer, requestId) : updated;
    }
    const share: RecordShare = {
      id: createId('share'),
      patientId,
      doctorId,
      recordIds,
      permission,
      expiresAt,
      createdAt: todayKey(),
      status: 'Active',
    };
    // The newest permission replaces older ones, so one record never has two for the same doctor.
    let next: ClinicState = {
      ...latest,
      shares: [share, ...withoutRecords(latest.shares, recordIds, current)],
    };
    next = withNotice(
      next,
      patientId,
      'record',
      `You shared ${describeShared(recordIds)} with ${doctorName}.`,
    );
    next = withNotice(
      next,
      doctorId,
      'record',
      requestId ? answer : `${name} shared ${describeShared(recordIds)} with you.`,
      requestId,
    );
    return withActivity(next, doctorId, 'access', 'Medical information shared', `by ${name}`);
  });
  return { error: null, updated: Boolean(same) };
}

/** Ends access at once: for the whole share, or for one record of it. */
export function revokeShare(patientId: string, shareId: string, recordId?: string): void {
  const share = getClinic().shares.find(
    (item) => item.id === shareId && item.patientId === patientId && item.status === 'Active',
  );
  if (!share || (recordId && !share.recordIds.includes(recordId))) return;
  const { doctorId } = share;
  const single = recordId !== undefined && share.recordIds.length > 1;
  const ended = single ? [recordId] : share.recordIds;
  updateClinic((state) => {
    const name = nameOfPatient(state, patientId);
    // Also takes these records out of any other active share with the same doctor.
    const shares = withoutRecords(
      state.shares.map((item) =>
        item.id === shareId && !single ? { ...item, status: 'Revoked' as const } : item,
      ),
      ended,
      (item) =>
        item.patientId === patientId && item.doctorId === doctorId && item.status === 'Active',
    );
    let next: ClinicState = { ...state, shares };
    next = withNotice(
      next,
      patientId,
      'record',
      single
        ? `${nameOfDoctor(state, doctorId)} can no longer open ${recordId === MEDICAL_HISTORY ? 'your medical history' : 'one of your records'}.`
        : `Access for ${nameOfDoctor(state, doctorId)} was revoked.`,
    );
    next = withNotice(
      next,
      doctorId,
      'record',
      `${name} ended your access to ${describeShared(ended)}.`,
    );
    next = withAudit(
      next,
      'access-ended',
      `${name} ended access of ${nameOfDoctor(state, doctorId)} to ${describeShared(ended)}.`,
      patientId,
      doctorId,
    );
    return withActivity(next, doctorId, 'access', 'Record access ended', `by ${name}`);
  });
}

/**
 * "Clear all data" of a patient. Appointments a doctor accepted stay in that doctor's history, so
 * they are only hidden here; the ones still to come are cancelled.
 */
export function clearPatientData(patientId: string): void {
  const files = getClinic().records.filter((item) => item.patientId === patientId && item.uploaded);
  const mine = (item: { patientId: string }) => item.patientId === patientId;
  updateClinic((state) => {
    const toCome = state.appointments.filter(
      (item) => mine(item) && statusOf(item) === 'Confirmed',
    );
    const name = nameOfPatient(state, patientId);
    const cleared: ClinicState = {
      ...state,
      records: state.records.filter((item) => !mine(item)),
      shares: state.shares.filter((item) => !mine(item)),
      requests: state.requests.filter((item) => !mine(item)),
      notices: state.notices.filter((item) => item.userId !== patientId),
      appointments: state.appointments
        .filter((item) => !mine(item) || item.acceptedAt)
        .map((item) =>
          mine(item)
            ? {
                ...item,
                hiddenForPatient: true,
                status: toCome.includes(item) ? 'Cancelled' : item.status,
              }
            : item,
        ),
    };
    // The doctors were counting on these visits, so they are told.
    return toCome.reduce(
      (next, visit) =>
        withAudit(
          withNotice(
            next,
            visit.doctorId,
            'appointment',
            `${name} cancelled the appointment for ${formatDay(visit.date)} at ${visit.time}.`,
          ),
          'appointment-cancelled',
          `${name} cancelled an appointment with ${nameOfDoctor(state, visit.doctorId)}.`,
          patientId,
          visit.doctorId,
        ),
      cleared,
    );
  });
  files.forEach((record) => void deleteFile(record.id));
}
