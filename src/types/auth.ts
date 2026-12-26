/**
 * `patient` and `doctor` have dashboards. `admin` exists in the type so the app is ready for it
 * (see config/roles.ts).
 */
export type Role = 'patient' | 'doctor' | 'admin';
/** Roles a person can pick on the sign-up screen. Admins are never self-registered. */
export type SignupRole = Extract<Role, 'patient' | 'doctor'>;
/** `pending` = doctor registered but not yet approved by an administrator. */
export type AccountStatus = 'active' | 'pending';

export interface User {
  id: string;
  /** Id of this person in the shared clinic data (types/clinic.ts). */
  profileId: string;
  role: Role;
  status: AccountStatus;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
}

export interface LoginValues { email: string; password: string; rememberMe: boolean }

export interface PatientValues {
  fullName: string; email: string; phone: string; dateOfBirth: string; gender: string;
  bloodGroup: string; address: string; password: string; confirmPassword: string; acceptTerms: boolean;
}

export interface DoctorValues {
  fullName: string; email: string; phone: string; specialization: string; licenseNumber: string;
  qualifications: string; experience: string; hospital: string; password: string; confirmPassword: string;
  acceptTerms: boolean;
}

export interface ForgotPasswordValues { email: string }

export type FormErrors<T> = Partial<Record<keyof T, string>>;

/** What a registration call reports back. `accountCreated` is false until a real backend exists. */
export interface RegistrationResult {
  accountCreated: boolean;
  email: string;
  /** Human-readable status to show the person. */
  message: string;
}

export interface PasswordResetResult {
  emailSent: boolean;
  message: string;
}

/** Router state passed from doctor registration to the Verification Pending screen. */
export interface DoctorPendingState {
  email?: string;
  notice?: string;
}
