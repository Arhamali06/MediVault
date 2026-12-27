import type { DocumentField } from '../config/doctorDocuments';
import type { DocumentKind } from './clinic';

/** Every role has its own dashboard (see config/roles.ts). */
export type Role = 'patient' | 'doctor' | 'admin';
/** Roles a person can pick on the sign-up screen. Admins are never self-registered. */
export type SignupRole = Extract<Role, 'patient' | 'doctor'>;
/** `pending` = doctor registered but not yet approved by an administrator. */
export type AccountStatus = 'active' | 'pending';

/** What a doctor can find out about their application. `unknown` = no application for this email. */
export type DoctorApprovalStatus = AccountStatus | 'changes' | 'rejected' | 'unknown';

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

/** The chosen files of a doctor; null = not chosen. */
export type DocumentValues = Record<DocumentField, File | null>;

export interface DoctorValues extends DocumentValues {
  fullName: string; cnic: string; dateOfBirth: string; gender: string; phone: string; city: string; photo: File | null;
  licenseNumber: string; licenseExpiry: string; specialization: string; qualifications: string; college: string;
  graduationYear: string; experience: string; hospital: string;
  email: string; password: string; confirmPassword: string; acceptTerms: boolean;
}

export interface CorrectionValues extends DocumentValues { cnic: string; licenseNumber: string; licenseExpiry: string }

/** What the administrator wants to have from a doctor again, with the details as they are now. */
export interface DoctorCorrection {
  message: string;
  documents: DocumentKind[];
  cnic: string;
  licenseNumber: string;
  licenseExpiry: string;
}

export interface ForgotPasswordValues { email: string }

export type FormErrors<T> = Partial<Record<keyof T, string>>;

/** What a registration call reports back. A failed one throws an AuthError. */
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
