import type { MedicalRecord } from '../data/mockData';

export type AppointmentStatus = 'Confirmed' | 'Cancelled';

export interface Appointment {
  id: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  date: string;
  time: string;
  fee: number | null;
  status: AppointmentStatus;
}

export interface SharedAccess {
  id: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  recordIds: string[];
  permission: 'View Only' | 'View and Download';
  expiresAt: string;
  createdAt: string;
  status: 'Active' | 'Revoked';
}

export interface Notification {
  id: string;
  text: string;
  createdAt: string;
  read: boolean;
}

export interface PatientProfile {
  fullName: string;
  displayName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  address: string;
}

/** Everything the dashboard keeps in localStorage. */
export interface PersistedState {
  records: MedicalRecord[];
  appointments: Appointment[];
  shares: SharedAccess[];
  profile: PatientProfile;
  notifications: Notification[];
  savedDoctorIds: string[];
}
