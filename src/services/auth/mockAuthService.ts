import { MOCK_ACCOUNTS, MOCK_AUTH_DELAYS_MS } from '../../config/mockAuth';
import type { AccountStatus, User } from '../../types/auth';
import { noteBlockedSignIn, noteSignIn, signInProblem } from '../clinic/accounts';
import { getClinic } from '../clinic/clinicStore';
import { AuthError } from './authError';
import type { AuthService } from './authService';
import { clearSession, getRememberedEmail, loadSession, saveSession, setRememberedEmail } from './mockSession';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const sameEmail = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();
const normalize = (email: string): string => email.trim().toLowerCase();

const NOT_ENABLED =
  'Account creation will be enabled once backend authentication (Supabase) is integrated. Nothing was saved or sent.';

function assertEmailFree(email: string): void {
  if (MOCK_ACCOUNTS.some((account) => sameEmail(email, account.email))) {
    throw new AuthError('EMAIL_TAKEN', 'An account with this email already exists.', {
      email: 'An account with this email already exists',
    });
  }
}

/**
 * TEMPORARY implementation: hardcoded accounts for every role (config/mockAuth.ts).
 * Registration only validates; it never creates or stores anything.
 */
export const mockAuthService: AuthService = {
  getCurrentUser() {
    const stored = loadSession();
    // Only trust the stored id and rebuild the user from config, so edited storage cannot change the role.
    const account = MOCK_ACCOUNTS.find((item) => item.user.id === stored?.id);
    return account ? { ...account.user } : null;
  },

  async signIn({ email, password, rememberMe }) {
    await wait(MOCK_AUTH_DELAYS_MS.signIn);
    const account = MOCK_ACCOUNTS.find((item) => sameEmail(email, item.email));
    if (!account || password !== account.password) {
      throw new AuthError('INVALID_CREDENTIALS', 'Incorrect email or password. Please try again.');
    }
    const user: User = { ...account.user };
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
    await wait(MOCK_AUTH_DELAYS_MS.register);
    assertEmailFree(values.email);
    return { accountCreated: false, email: normalize(values.email), message: NOT_ENABLED };
  },

  async registerDoctor(values) {
    await wait(MOCK_AUTH_DELAYS_MS.register);
    assertEmailFree(values.email);
    return {
      accountCreated: false,
      email: normalize(values.email),
      message: 'Demo mode: your details were validated but not sent anywhere. Doctor registration and verification will be enabled once backend authentication (Supabase) is integrated.',
    };
  },

  async requestPasswordReset(email) {
    await wait(MOCK_AUTH_DELAYS_MS.passwordReset);
    return {
      emailSent: false,
      message: `Password reset by email will be available once backend authentication (Supabase) is integrated. No email was sent to ${email.trim()}.`,
    };
  },

  async getDoctorVerificationStatus(): Promise<AccountStatus> {
    await wait(MOCK_AUTH_DELAYS_MS.statusCheck);
    return 'pending';
  },

  getRememberedEmail,
};
