import { MOCK_AUTH_DELAYS_MS, MOCK_PATIENT_ACCOUNT } from '../../config/mockAuth';
import type { AccountStatus, User } from '../../types/auth';
import { AuthError } from './authError';
import type { AuthService } from './authService';
import { clearSession, getRememberedEmail, loadSession, saveSession, setRememberedEmail } from './mockSession';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const sameEmail = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();
const normalize = (email: string): string => email.trim().toLowerCase();

const NOT_ENABLED =
  'Account creation will be enabled once backend authentication (Supabase) is integrated. Nothing was saved or sent.';

function assertEmailFree(email: string): void {
  if (sameEmail(email, MOCK_PATIENT_ACCOUNT.email)) {
    throw new AuthError('EMAIL_TAKEN', 'An account with this email already exists.', {
      email: 'An account with this email already exists',
    });
  }
}

/**
 * TEMPORARY implementation: one hardcoded Patient account (config/mockAuth.ts).
 * Registration only validates; it never creates or stores anything.
 */
export const mockAuthService: AuthService = {
  getCurrentUser() {
    const stored = loadSession();
    // Only trust the stored id and rebuild the user from config, so edited storage cannot change the role.
    if (!stored || stored.id !== MOCK_PATIENT_ACCOUNT.user.id) return null;
    const user: User = { ...MOCK_PATIENT_ACCOUNT.user };
    return user;
  },

  async signIn({ email, password, rememberMe }) {
    await wait(MOCK_AUTH_DELAYS_MS.signIn);
    if (!sameEmail(email, MOCK_PATIENT_ACCOUNT.email) || password !== MOCK_PATIENT_ACCOUNT.password) {
      throw new AuthError('INVALID_CREDENTIALS', 'Incorrect email or password. Please try again.');
    }
    const user: User = { ...MOCK_PATIENT_ACCOUNT.user };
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
