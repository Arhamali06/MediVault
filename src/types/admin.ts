import type { PatientPhoto } from '../assets/doctor';
import type { DoctorApplication, Verification } from './clinic';

/**
 * What the Admin Dashboard shows. These types leave out medical data on purpose (records, history,
 * blood group, conditions, the reason of an appointment), so no admin page can display it.
 */

/** "Inactive" is worked out: an active account that nobody signed in to for 90 days. */
export type AccountStatus = 'Active' | 'Inactive' | 'Suspended';

interface Person {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  status: AccountStatus;
  registeredAt: string;
  /** '' = never. */
  lastLoginAt: string;
}

export interface AdminPatient extends Person {
  role: 'Patient';
  pid: string;
  gender: string;
  dateOfBirth: string;
  photo?: PatientPhoto;
}

export type ApplicationStatus =
  'New' | 'Under Review' | 'Changes Requested' | 'Approved' | 'Rejected';

export interface AdminDoctor extends Person {
  role: 'Doctor';
  specialty: string;
  qualifications: string;
  experience: number;
  about: string;
  hospital: string;
  licenseNumber: string;
  verification: Verification;
  application: DoctorApplication;
  /** Address of the portrait. */
  image: string;
}

export type AdminUser = AdminPatient | AdminDoctor;

/** Pending and Accepted are what patients and doctors see as Requested and Confirmed. */
export type VisitStatus =
  'Pending' | 'Accepted' | 'Rejected' | 'Completed' | 'Cancelled' | 'No-show' | 'Expired';

export interface AdminVisit {
  id: string;
  /** Short number shown in the interface, such as "APT-3F9A21". */
  code: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  date: string;
  time: string;
  bookedAt: string;
  acceptedAt: string;
  status: VisitStatus;
}

export interface AdminPreferences {
  verificationAlerts: boolean;
  userAlerts: boolean;
  securityAlerts: boolean;
  platformUpdates: boolean;
  autoSignOut: boolean;
  compactMenu: boolean;
  rowsPerPage: number;
}

export interface AdminProfile {
  name: string;
  email: string;
  phone: string;
  /** Data URL of an uploaded photo; '' shows the initials. */
  photo: string;
}

export interface AdminState {
  profile: AdminProfile;
  preferences: AdminPreferences;
}
