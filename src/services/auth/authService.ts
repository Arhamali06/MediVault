import type {
  CorrectionValues,
  DoctorApprovalStatus,
  DoctorCorrection,
  DoctorValues,
  LoginValues,
  PasswordResetResult,
  PatientValues,
  RegistrationResult,
  User,
} from '../../types/auth';

/**
 * The contract the UI depends on. Components and context never talk to a backend directly, they
 * only use this interface (through AuthContext). To connect a backend, write a class/object that
 * implements it and change the one export in services/auth/index.ts.
 *
 * Notes for the backend implementation:
 *  - `getCurrentUser` is synchronous here because the mock reads browser storage. A backend is
 *    asked asynchronously, so make it a Promise and add an `isLoading` flag to AuthContext.
 *  - `signIn` must resolve the user's role and doctor `status`.
 *  - Registration should return `accountCreated: true` (or an email-confirmation message).
 */
export interface AuthService {
  getCurrentUser(): User | null;
  signIn(values: LoginValues): Promise<User>;
  signOut(): Promise<void>;
  /** Changes the password of the signed-in user. Rejects when `current` is wrong. */
  changePassword(current: string, next: string): Promise<void>;
  registerPatient(values: PatientValues): Promise<RegistrationResult>;
  registerDoctor(values: DoctorValues): Promise<RegistrationResult>;
  requestPasswordReset(email: string): Promise<PasswordResetResult>;
  getDoctorVerificationStatus(email: string): Promise<DoctorApprovalStatus>;
  /**
   * What a doctor has to send again. Only known right after `signIn` failed with CHANGES_REQUESTED,
   * which means that the password was right; null otherwise.
   */
  getDoctorCorrection(): DoctorCorrection | null;
  submitDoctorCorrection(values: CorrectionValues): Promise<void>;
  /** Email to pre-fill on the login form when "Remember me" was used. */
  getRememberedEmail(): string;
}
