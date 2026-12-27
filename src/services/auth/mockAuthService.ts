import { MOCK_ACCOUNTS, MOCK_AUTH_DELAYS_MS } from '../../config/mockAuth';
import { DOCUMENTS } from '../../config/doctorDocuments';
import type {
  DoctorApprovalStatus,
  DocumentValues,
  RegistrationResult,
  User,
} from '../../types/auth';
import type { DoctorDocument } from '../../types/clinic';
import { deleteFile, saveFile } from '../../utils/fileStore';
import { createId } from '../../utils/id';
import { resizePhoto } from '../../utils/resizePhoto';
import { accountOf, noteBlockedSignIn, noteSignIn, signInProblem } from '../clinic/accounts';
import { getClinic, updateClinic } from '../clinic/clinicStore';
import * as registration from '../clinic/registration';
import { AuthError } from './authError';
import type { AuthService } from './authService';
import {
  canHash,
  hashPassword,
  loadCredentials,
  matchesPassword,
  saveCredential,
  type Credential,
} from './mockCredentials';
import {
  clearSession,
  getRememberedEmail,
  loadSession,
  saveSession,
  setRememberedEmail,
} from './mockSession';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const sameEmail = (a: string, b: string): boolean =>
  a.trim().toLowerCase() === b.trim().toLowerCase();
const normalize = (email: string): string => email.trim().toLowerCase();

const demoAccount = (email: string) =>
  MOCK_ACCOUNTS.find((account) => sameEmail(email, account.email));
const credentialOf = (email: string): Credential | undefined =>
  loadCredentials().find((item) => sameEmail(email, item.email));

/** A changed or registered password is stored as a hash; until then a demo account uses the one in config. */
async function isPasswordOf(email: string, password: string): Promise<boolean> {
  const credential = credentialOf(email);
  return credential
    ? matchesPassword(credential, password)
    : demoAccount(email)?.password === password;
}

/** The signed-in user behind a registered account, or null when the person is no longer in the data. */
function registeredUser({ profileId, role, email }: Credential): User | null {
  // An entry of a demo account only holds its new password, and nobody can register as administrator.
  if (role === 'admin' || demoAccount(email)) return null;
  const state = getClinic();
  const person = (role === 'doctor' ? state.doctors : state.patients).find(
    (item) => item.id === profileId,
  );
  if (!person) return null;
  return {
    id: `user-${profileId}`,
    profileId,
    role,
    status:
      role === 'doctor' &&
      state.doctors.find((item) => item.id === profileId)?.verification !== 'Verified'
        ? 'pending'
        : 'active',
    fullName: person.name,
    email,
    phone: person.phone,
    createdAt: state.accounts.find((item) => item.id === profileId)?.registeredAt ?? '',
  };
}

const registeredUsers = (): User[] =>
  loadCredentials()
    .map(registeredUser)
    .filter((user): user is User => user !== null);

function assertEmailFree(email: string): void {
  const taken =
    demoAccount(email) !== undefined ||
    registeredUsers().some((user) => sameEmail(email, user.email)) ||
    registration.isEmailInUse(email);
  if (taken) {
    throw new AuthError('EMAIL_TAKEN', 'An account with this email already exists.', {
      email: 'An account with this email already exists',
    });
  }
}

/** One CNIC and one PMDC number belong to one doctor. */
function assertDoctorIsNew(cnic: string, license: string, exceptId = ''): void {
  const fields: Record<string, string> = {};
  if (registration.isCnicInUse(cnic, exceptId)) {
    fields.cnic = 'A doctor with this CNIC is already registered';
  }
  if (registration.isLicenseInUse(license, exceptId)) {
    fields.licenseNumber = 'A doctor with this PMDC number is already registered';
  }
  const [message] = Object.values(fields);
  if (message) throw new AuthError('UNKNOWN', message, fields);
}

const dropFiles = (documents: DoctorDocument[]) =>
  Promise.all(documents.map(({ fileId }) => deleteFile(fileId)));

/** Keeps the chosen files. All of them are stored, or none. */
async function storeDocuments(values: DocumentValues): Promise<DoctorDocument[]> {
  const chosen = DOCUMENTS.flatMap(({ kind, field }) => {
    const file = values[field];
    return file ? [{ file, kind, fileName: file.name, fileId: createId('file') }] : [];
  });
  const stored = await Promise.all(chosen.map(({ fileId, file }) => saveFile(fileId, file)));
  const documents = chosen.map(({ kind, fileName, fileId }) => ({ kind, fileName, fileId }));
  if (stored.every(Boolean)) return documents;
  await dropFiles(documents);
  throw new AuthError(
    'UNKNOWN',
    'Your documents could not be saved in this browser. Free up storage and try again.',
  );
}

/** The doctor who entered the right password and has to send documents. Forgotten on a reload. */
let correctingId = '';

/** Checks the email, stores the person and then the sign-in details. */
async function createAccount(
  values: { email: string; password: string },
  role: 'patient' | 'doctor',
  addPerson: (email: string) => string | null,
  message: string,
): Promise<RegistrationResult> {
  await wait(MOCK_AUTH_DELAYS_MS.register);
  const email = normalize(values.email);
  assertEmailFree(email);
  if (!canHash()) {
    throw new AuthError(
      'UNKNOWN',
      'Accounts can only be created on a secure (https) address or on localhost.',
    );
  }
  const secret = await hashPassword(values.password);
  assertEmailFree(email); // another tab may have used it in the meantime
  const before = getClinic();
  const profileId = addPerson(email);
  if (!profileId || !saveCredential({ profileId, role, email, ...secret })) {
    updateClinic(() => before);
    throw new AuthError(
      'UNKNOWN',
      'Your account could not be saved in this browser. Free up storage and try again.',
    );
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
    const account = demoAccount(email);
    const credential = credentialOf(email);
    let user: User | null = null;
    if (await isPasswordOf(email, password)) {
      user = account ? { ...account.user } : credential ? registeredUser(credential) : null;
    }
    if (!user) {
      throw new AuthError('INVALID_CREDENTIALS', 'Incorrect email or password. Please try again.');
    }
    correctingId = '';
    const problem = signInProblem(getClinic(), user);
    if (problem) {
      noteBlockedSignIn(user.profileId);
      const suspended = accountOf(getClinic(), user.profileId)?.status !== 'Active';
      if (user.role === 'doctor' && !suspended && registration.openCorrection(user.profileId)) {
        correctingId = user.profileId;
        throw new AuthError('CHANGES_REQUESTED', problem);
      }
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

  async changePassword(current, next) {
    await wait(MOCK_AUTH_DELAYS_MS.passwordChange);
    const user = mockAuthService.getCurrentUser();
    if (!user)
      throw new AuthError('UNKNOWN', 'You are signed out. Sign in again to change your password.');
    if (!canHash()) {
      throw new AuthError(
        'UNKNOWN',
        'Passwords can only be changed on a secure (https) address or on localhost.',
      );
    }
    if (!(await isPasswordOf(user.email, current))) {
      throw new AuthError('INVALID_CREDENTIALS', 'Your current password is incorrect.');
    }
    const { profileId, role, email } = user;
    if (
      !saveCredential({ profileId, role, email: normalize(email), ...(await hashPassword(next)) })
    ) {
      throw new AuthError(
        'UNKNOWN',
        'The new password could not be saved in this browser. Your old one still works.',
      );
    }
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
    const { cnic, dateOfBirth, gender, graduationYear, licenseExpiry } = values;
    const licenseNumber = values.licenseNumber.trim();
    assertDoctorIsNew(cnic, licenseNumber);
    assertEmailFree(values.email);
    const photo = values.photo
      ? await resizePhoto(values.photo).catch(() => {
          throw new AuthError('UNKNOWN', 'The photo could not be read.', {
            photo: 'This photo cannot be read. Choose another one',
          });
        })
      : '';
    const documents = await storeDocuments(values);
    const register = (email: string) => {
      assertDoctorIsNew(cnic, licenseNumber); // another tab may have used them in the meantime
      return registration.registerDoctor({
        name: values.fullName.trim(),
        email,
        phone: values.phone.trim(),
        specialization: values.specialization,
        licenseNumber,
        qualifications: values.qualifications.trim(),
        experience: Number(values.experience),
        hospital: values.hospital.trim(),
        city: values.city.trim(),
        photo,
        details: {
          cnic,
          dateOfBirth,
          gender,
          graduationYear,
          licenseExpiry,
          college: values.college.trim(),
        },
        documents,
      });
    };
    try {
      return await createAccount(
        values,
        'doctor',
        register,
        'Your application and documents were sent to the administrator. You can sign in once it is approved.',
      );
    } catch (error) {
      await dropFiles(documents);
      throw error;
    }
  },

  async requestPasswordReset(email) {
    await wait(MOCK_AUTH_DELAYS_MS.passwordReset);
    return {
      emailSent: false,
      message: `Password reset by email will be available once a backend is connected. No email was sent to ${email.trim()}.`,
    };
  },

  async getDoctorVerificationStatus(email): Promise<DoctorApprovalStatus> {
    await wait(MOCK_AUTH_DELAYS_MS.statusCheck);
    const user = registeredUsers().find(
      (item) => item.role === 'doctor' && sameEmail(email, item.email),
    );
    const doctor = getClinic().doctors.find((item) => item.id === user?.profileId);
    if (!doctor) return 'unknown';
    if (doctor.verification === 'Rejected') return 'rejected';
    if (registration.openCorrection(doctor.id)) return 'changes';
    return doctor.verification === 'Verified' ? 'active' : 'pending';
  },

  getDoctorCorrection() {
    const application = correctingId ? registration.openCorrection(correctingId) : null;
    const doctor = getClinic().doctors.find((item) => item.id === correctingId);
    if (!application || !doctor) return null;
    return {
      message: application.reason,
      documents: application.requested,
      cnic: application.details.cnic,
      licenseNumber: doctor.licenseNumber,
      licenseExpiry: application.details.licenseExpiry,
    };
  },

  async submitDoctorCorrection(values) {
    await wait(MOCK_AUTH_DELAYS_MS.register);
    const { cnic, licenseExpiry } = values;
    const licenseNumber = values.licenseNumber.trim();
    const id = correctingId;
    assertDoctorIsNew(cnic, licenseNumber, id);
    const documents = await storeDocuments(values);
    const problem = registration.correctApplication(id, {
      documents,
      cnic,
      licenseNumber,
      licenseExpiry,
    });
    if (problem) {
      await dropFiles(documents);
      throw new AuthError('UNKNOWN', problem);
    }
    correctingId = '';
  },

  getRememberedEmail,
};
