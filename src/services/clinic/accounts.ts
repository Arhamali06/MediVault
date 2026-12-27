import type { User } from '../../types/auth';
import type { Account, ClinicDoctor, ClinicState } from '../../types/clinic';
import { updateClinic } from './clinicStore';
import { withAdminNotice, withAudit } from './events';

/** What an account may do. An Admin changes it in admin.ts. */

export const accountOf = (state: ClinicState, id: string): Account | undefined =>
  state.accounts.find((item) => item.id === id);

/** Verified by an Admin and not suspended: patients can find and book this doctor. */
export const isDoctorListed = (state: ClinicState, doctor: ClinicDoctor): boolean =>
  doctor.verification === 'Verified' && accountOf(state, doctor.id)?.status === 'Active';

/** Why this person may not use MediVault right now, or null. The Admin account cannot be blocked. */
export function signInProblem(
  state: ClinicState,
  { role, profileId }: Pick<User, 'role' | 'profileId'>,
): string | null {
  if (role === 'admin') return null;
  const account = accountOf(state, profileId);
  if (!account) return 'This account no longer exists.';
  if (account.status !== 'Active') {
    return 'Your account has been suspended. Please contact the MediVault administrator.';
  }
  if (role === 'doctor') {
    const doctor = state.doctors.find((item) => item.id === profileId);
    if (doctor?.verification === 'Rejected') {
      const { reason } = state.applications.find((item) => item.id === profileId) ?? {};
      return `Your application as a doctor was rejected.${reason ? ` Reason: ${reason}` : ''}`;
    }
    if (state.applications.find((item) => item.id === profileId)?.stage === 'Changes Requested') {
      if (doctor?.verification === 'Pending')
        return 'The administrator needs new documents from you.';
    }
    if (doctor?.verification !== 'Verified') {
      return 'Your account is waiting for verification by an administrator.';
    }
  }
  return null;
}

export const noteSignIn = (id: string): void =>
  updateClinic((state) =>
    accountOf(state, id)
      ? {
          ...state,
          accounts: state.accounts.map((item) =>
            item.id === id ? { ...item, lastLoginAt: new Date().toISOString() } : item,
          ),
        }
      : state,
  );

/** Someone entered the right password of a suspended account. A waiting doctor who tries is normal. */
export const noteBlockedSignIn = (id: string): void =>
  updateClinic((state) => {
    if (accountOf(state, id)?.status !== 'Suspended') return state;
    const name = [...state.patients, ...state.doctors].find((item) => item.id === id)?.name ?? '';
    const text = `${name} tried to sign in to an account that is not allowed to.`;
    return withAdminNotice(
      withAudit(state, 'sign-in-blocked', text, id),
      'security',
      'Unusual account activity',
      text,
      id,
    );
  });
