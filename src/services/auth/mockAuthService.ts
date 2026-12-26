import { MOCK_ACCOUNTS, MOCK_AUTH_DELAYS_MS } from '../../config/mockAuth';
import type { DoctorApprovalStatus, RegistrationResult, User } from '../../types/auth';
import { noteBlockedSignIn, noteSignIn, signInProblem } from '../clinic/accounts';
import { getClinic, updateClinic } from '../clinic/clinicStore';
import * as registration from '../clinic/registration';
import { AuthError } from './authError';
import type { AuthService } from './authService';
import { canHash, hashPassword, loadCredentials, matchesPassword, saveCredential, type Credential } from './mockCredentials';
import { clearSession, getRememberedEmail, loadSession, saveSession, setRememberedEmail } from './mockSession';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const sameEmail = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();
const normalize = (email: string): string => email.trim().toLowerCase();

/** The signed-in user behind a registered account, or null when the person is no longer in the data. */
function registeredUser({ profileId, role, email }: Credential): User | null {
  const state = getClinic();
  const person = (role === 'doctor' ? state.doctors : state.patients).find((item) => item.id === profileId);
  if (!person) return null;
  return {
    id: `user-${profileId}`,
    profileId,
    role,
    status: role === 'doctor' && state.doctors.find((item) => item.id === profileId)?.verification !== 'Verified'
      ? 'pending'
      : 'active',
    fullName: person.name,
    email,
    phone: person.phone,
    createdAt: state.accounts.find((item) => item.id === profileId)?.registeredAt ?? '',
  };
}

const registeredUsers = (): User[] =>
  loadCredentials().map(registeredUser).filter((user): user is User => user !== null);

function assertEmailFree(email: string): void {
  const taken =
    MOCK_ACCOUNTS.some((account) => sameEmail(email, account.email)) ||
    registeredUsers().some((user) => sameEmail(email, user.email)) ||
    registration.isEmailInUse(email);
  if (taken) {
    throw new AuthError('EMAIL_TAKEN', 'An account with this email already exists.', {
      email: 'An account with this email already exists',
    });
  }
}

/** Checks the email, stores the person and then the sign-in details. */
async function createAccount(
  values: { email: string; password: string },
  role: Credential['role'],
  addPerson: (email: string) => string | null,
  message: string,
): Promise<RegistrationResult> {
  await wait(MOCK_AUTH_DELAYS_MS.register);
  const email = normalize(values.email);
  assertEmailFree(email);
  if (!canHash()) {
    throw new AuthError('UNKNOWN', 'Accounts can only be created on a secure (https) address or on localhost.');
  }
  const secret = await hashPassword(values.password);
  assertEmailFree(email); // another tab may have used it in the meantime
  const before = getClinic();
  const profileId = addPerson(email);
  if (!profileId || !saveCredential({ profileId, role, email, ...secret })) {
    updateClinic(() => before);
    throw new AuthError('UNKNOWN', 'Your account could not be saved in this browser. Free up storage and try again.');
  }
  return { accountCreated: true, email, message };
}

/**
 * TEMPORARY implementation: the demo accounts of config/mockAuth.ts, and the accounts people register
 * in this browser (mockCredentials.ts holds the sign-in details, the shared clinic data the person).
 */
export const mockAuthService: AuthService = {
  getCurrentUser() {
    const stored = loadSession();
    // Only trust the stored id and rebuild the user from config, so edited storage cannot change the role.
    const account = MOCK_ACCOUNTS.find((item) => item.user.id === stored?.id);
    if (account) return { ...account.user };
    return registeredUsers().find((user) => user.id === stored?.id) ?? null;
  },

  async signIn({ email, password, rememberMe }) {
    await wait(MOCK_AUTH_DELAYS_MS.signIn);
    const account = MOCK_ACCOUNTS.find((item) => sameEmail(email, item.email));
    let user: User | null = account && password === account.password ? { ...account.user } : null;
    if (!account) {
      const credential = loadCredentials().find((item) => sameEmail(email, item.email));
      if (credential && (await matchesPassword(credential, password))) user = registeredUser(credential);
    }
    if (!user) {
      throw new AuthError('INVALID_CREDENTIALS', 'Incorrect email or password. Please try again.');
    }
    const problem = signInProblem(getClinic(), user);
    if (problem) {
      noteBlockedSignIn(user.profileId);
      throw new AuthError('ACCOUNT_BLOCKED', problem);
    }
    noteSignIn(user.profileId);
    saveSession(user, rememberMe);
    setRememberedEmail(rememberMe ? user.email : null);
    return user;
  },

  async signOut() {
    clearSession();
  },

  async registerPatient(values) {
    const { dateOfBirth, gender, bloodGroup } = values;
    return createAccount(
      values,
      'patient',
      (email) =>
        registration.registerPatient({
          name: values.fullName.trim(),
          email,
          phone: values.phone.trim(),
          address: values.address.trim(),
          dateOfBirth,
          gender,
          bloodGroup,
        }),
      'You can now sign in with your email and password.',
    );
  },

  async registerDoctor(values) {
    return createAccount(
      values,
      'doctor',
      (email) =>
        registration.registerDoctor({
          name: values.fullName.trim(),
          email,
          phone: values.phone.trim(),
          specialization: values.specialization,
          licenseNumber: values.licenseNumber.trim(),
          qualifications: values.qualifications.trim(),
          experience: Number(values.experience),
          hospital: values.hospital.trim(),
        }),
      'Your application was sent to the administrator. You can sign in once it is approved.',
    );
  },

  async requestPasswordReset(email) {
    await wait(MOCK_AUTH_DELAYS_MS.passwordReset);
    return {
      emailSent: false,
      message: `Password reset by email will be available once backend authentication (Supabase) is integrated. No email was sent to ${email.trim()}.`,
    };
  },

  async getDoctorVerificationStatus(email): Promise<DoctorApprovalStatus> {
    await wait(MOCK_AUTH_DELAYS_MS.statusCheck);
    const user = registeredUsers().find((item) => item.role === 'doctor' && sameEmail(email, item.email));
    const doctor = getClinic().doctors.find((item) => item.id === user?.profileId);
    if (!doctor) return 'unknown';
    if (doctor.verification === 'Rejected') return 'rejected';
    return doctor.verification === 'Verified' ? 'active' : 'pending';
  },

  getRememberedEmail,
};
