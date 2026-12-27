import { CHECKS, missingDocuments } from '../../config/doctorDocuments';
import { ADMIN_ID } from '../../config/roles';
import type {
  Account,
  AccountState,
  AuditKind,
  CheckId,
  ClinicDoctor,
  ClinicState,
  DoctorApplication,
  DocumentKind,
  Verification,
} from '../../types/clinic';
import { todayKey } from '../../utils/dates';
import { getFile } from '../../utils/fileStore';
import * as rule from '../../utils/validation/rules';
import { accountOf } from './accounts';
import { getClinic, updateClinic } from './clinicStore';
import { withAdminNotice, withAudit } from './events';

/**
 * Everything the Admin can change: accounts, contact details and the verification of doctors. There
 * is no function for medical records, history, prescriptions or notes, because an Admin has no
 * access to them. Functions return an error message or null.
 */

export const MAX_REJECTION_REASON = 300;

const nameOf = (state: ClinicState, id: string): string =>
  [...state.doctors, ...state.patients].find((person) => person.id === id)?.name ?? 'Unknown';

const change = (state: ClinicState, id: string, changes: Partial<Account>): ClinicState => ({
  ...state,
  accounts: state.accounts.map((item) => (item.id === id ? { ...item, ...changes } : item)),
});

/* ---- Accounts ---- */

/** Suspends or reactivates accounts. Returns how many really changed. Nothing is deleted. */
export function setAccountStatus(ids: string[], status: AccountState): number {
  const targets = ids.filter((id) => {
    const account = accountOf(getClinic(), id);
    return account && account.status !== status;
  });
  if (!targets.length) return 0;
  const verb = status === 'Suspended' ? 'suspended' : 'reactivated';
  updateClinic((state) => {
    let next = state;
    targets.forEach((id) => {
      const text = `${nameOf(state, id)}'s account was ${verb}.`;
      next = withAudit(change(next, id, { status }), `account-${verb}`, text, ADMIN_ID, id);
      if (targets.length === 1) {
        next = withAdminNotice(next, 'security', `Account ${verb}`, text, id);
      }
    });
    return targets.length === 1
      ? next
      : withAdminNotice(
          next,
          'security',
          `Accounts ${verb}`,
          `${targets.length} accounts were ${verb}.`,
        );
  });
  return targets.length;
}

export interface UserDetails {
  name: string;
  email: string;
  phone: string;
  address: string;
}

/** Contact details only. What a doctor practises is part of the verification, not of this form. */
export function editUser(id: string, details: UserDetails): string | null {
  const clean: UserDetails = {
    name: details.name.trim(),
    email: details.email.trim(),
    phone: details.phone.trim(),
    address: details.address.trim(),
  };
  const problem = rule.fullName(clean.name) ?? rule.email(clean.email) ?? rule.phone(clean.phone);
  if (problem) return problem;
  const state = getClinic();
  const people = [...state.patients, ...state.doctors];
  if (!people.some((person) => person.id === id)) return 'This user no longer exists.';
  const email = clean.email.toLowerCase();
  if (people.some((person) => person.id !== id && person.email.toLowerCase() === email)) {
    return 'Another account already uses this email address.';
  }
  updateClinic((current) =>
    withAudit(
      {
        ...current,
        patients: current.patients.map((item) => (item.id === id ? { ...item, ...clean } : item)),
        doctors: current.doctors.map((item) =>
          item.id === id
            ? {
                ...item,
                ...clean,
                // The display name follows the full name until the doctor chooses a different one.
                displayName: item.displayName === item.name ? clean.name : item.displayName,
              }
            : item,
        ),
      },
      'account-edited',
      `The contact details of ${clean.name} were changed.`,
      ADMIN_ID,
      id,
    ),
  );
  return null;
}

/* ---- Doctor verification ---- */

/** Which decision may follow which. A verified doctor is not rejected later but suspended. */
const ALLOWED_FROM: Record<Verification, Verification> = {
  Verified: 'Pending',
  Rejected: 'Pending',
  Pending: 'Rejected',
};

function decide(
  doctorId: string,
  verification: Verification,
  application: Partial<DoctorApplication>,
  kind: AuditKind,
  outcome: string,
  title?: string,
): string | null {
  const doctor = getClinic().doctors.find((item) => item.id === doctorId);
  if (!doctor) return 'This application no longer exists.';
  if (doctor.verification !== ALLOWED_FROM[verification]) {
    return `This application is ${doctor.verification.toLowerCase()} and cannot be changed this way.`;
  }
  const text = `The verification of ${doctor.name} was ${outcome}.`;
  updateClinic((state) => {
    const next = withAudit(
      {
        ...state,
        doctors: state.doctors.map((item) =>
          item.id === doctorId ? { ...item, verification } : item,
        ),
        applications: state.applications.map((item) =>
          item.id === doctorId ? { ...item, ...application } : item,
        ),
      },
      kind,
      text,
      ADMIN_ID,
      doctorId,
    );
    return title ? withAdminNotice(next, 'verification', title, text, doctorId) : next;
  });
  return null;
}

/** Opening a new application moves it to "Under Review". */
export function startReview(doctorId: string): void {
  const state = getClinic();
  const isNew = state.applications.some((item) => item.id === doctorId && item.stage === 'New');
  const doctor = state.doctors.find((item) => item.id === doctorId);
  if (!isNew || doctor?.verification !== 'Pending') return;
  updateClinic((current) =>
    withAudit(
      {
        ...current,
        applications: current.applications.map((item) =>
          item.id === doctorId ? { ...item, stage: 'Under Review' } : item,
        ),
      },
      'review-started',
      `The application of ${doctor.name} is under review.`,
      ADMIN_ID,
      doctorId,
    ),
  );
}

const changeApplication = (
  state: ClinicState,
  id: string,
  changes: Partial<DoctorApplication>,
): ClinicState => ({
  ...state,
  applications: state.applications.map((item) => (item.id === id ? { ...item, ...changes } : item)),
});

export const isLicenseExpired = ({ details }: DoctorApplication): boolean =>
  Boolean(details.licenseExpiry) && details.licenseExpiry < todayKey();

/** Why this doctor cannot be approved yet, or null. */
export function approvalProblem(
  { specialty }: Pick<ClinicDoctor, 'specialty'>,
  application: DoctorApplication,
): string | null {
  const missing = missingDocuments(specialty, application);
  if (missing.length) return `Still missing: ${missing.join(', ')}.`;
  if (isLicenseExpired(application)) return 'The license has expired. Ask for a renewed one.';
  return CHECKS.every(({ id }) => application.checks.includes(id))
    ? null
    : 'Confirm every point of the checklist first.';
}

export function setCheck(doctorId: string, check: CheckId, on: boolean): void {
  updateClinic((state) => {
    const doctor = state.doctors.find((item) => item.id === doctorId);
    const application = state.applications.find((item) => item.id === doctorId);
    if (!application || doctor?.verification !== 'Pending') return state;
    const others = application.checks.filter((id) => id !== check);
    return changeApplication(state, doctorId, { checks: on ? [...others, check] : others });
  });
}

export function approveDoctor(doctorId: string): string | null {
  const { doctors, applications } = getClinic();
  const doctor = doctors.find((item) => item.id === doctorId);
  const application = applications.find((item) => item.id === doctorId);
  if (!doctor || !application) return 'This application no longer exists.';
  const problem = approvalProblem(doctor, application);
  if (problem) return problem;
  return decide(
    doctorId,
    'Verified',
    {
      stage: 'Under Review',
      reviewedAt: new Date().toISOString(),
      reason: '',
      requested: [],
    },
    'doctor-approved',
    'approved',
    'Doctor application approved',
  );
}

/** Sends the application back to the doctor, who then hands in these documents again. */
export function requestChanges(
  doctorId: string,
  requested: DocumentKind[],
  text: string,
): string | null {
  const reason = text.trim();
  if (!requested.length) return 'Choose at least one document.';
  if (!reason) return 'Tell the doctor what has to change.';
  if (reason.length > MAX_REJECTION_REASON) {
    return `Keep the message under ${MAX_REJECTION_REASON} characters.`;
  }
  const doctor = getClinic().doctors.find((item) => item.id === doctorId);
  if (!doctor) return 'This application no longer exists.';
  if (doctor.verification !== 'Pending') {
    return `This application is ${doctor.verification.toLowerCase()} and cannot be changed this way.`;
  }
  updateClinic((state) =>
    withAudit(
      changeApplication(state, doctorId, { stage: 'Changes Requested', requested, reason }),
      'changes-requested',
      `${doctor.name} was asked to send documents again.`,
      ADMIN_ID,
      doctorId,
    ),
  );
  return null;
}

/** The file of an application document, for the Admin only. */
export const loadApplicationFile = async (fileId: string): Promise<File | null> =>
  getClinic().applications.some(({ documents }) => documents.some((item) => item.fileId === fileId))
    ? getFile(fileId)
    : null;

export function rejectDoctor(doctorId: string, text: string): string | null {
  const reason = text.trim();
  if (!reason) return 'Enter the reason for the rejection.';
  if (reason.length > MAX_REJECTION_REASON) {
    return `Keep the reason under ${MAX_REJECTION_REASON} characters.`;
  }
  return decide(
    doctorId,
    'Rejected',
    { stage: 'Under Review', reviewedAt: new Date().toISOString(), reason, requested: [] },
    'doctor-rejected',
    'rejected',
    'Doctor application rejected',
  );
}

/** Puts a rejected application back in the list of pending ones. */
export const reopenApplication = (doctorId: string): string | null =>
  decide(
    doctorId,
    'Pending',
    { stage: 'Under Review', reviewedAt: '', reason: '' },
    'review-reopened',
    'reopened',
  );

/* ---- Notifications ---- */

export const markAdminNotices = (read: boolean, id?: string): void =>
  updateClinic((state) => ({
    ...state,
    adminNotices: state.adminNotices.map((item) =>
      id === undefined || item.id === id ? { ...item, read } : item,
    ),
  }));

export const clearAdminNotices = (ids: string[]): void =>
  updateClinic((state) => ({
    ...state,
    adminNotices: state.adminNotices.filter((item) => !ids.includes(item.id)),
  }));
