import type { PatientPhoto } from '../assets/doctor';
import type { Notification } from './patient';

export type PatientStatus = 'Active' | 'Follow-up' | 'Inactive';

export interface DoctorPatient {
  id: string;
  /** Patient number shown in the interface, such as "MV-00124". */
  pid: string;
  name: string;
  gender: 'Female' | 'Male';
  dateOfBirth: string;
  phone: string;
  email: string;
  city: string;
  status: PatientStatus;
  conditions: string[];
  summary: string;
  /** Last visit before the appointments kept in this app. Date key, or '' when unknown. */
  lastVisit: string;
  registeredOn: string;
  photo?: PatientPhoto;
}

export type VisitType = 'Consultation' | 'Follow-up' | 'Routine Checkup' | 'Lab Results Review';

export type VisitStatus =
  'Pending' | 'Confirmed' | 'Completed' | 'Cancelled' | 'Rejected' | 'No-show';

export interface Visit {
  id: string;
  patientId: string;
  date: string;
  /** Start time such as "09:00 AM". Every visit lasts 30 minutes. */
  time: string;
  type: VisitType;
  status: VisitStatus;
}

export type RecordCategory =
  'Medical Report' | 'Prescription' | 'Lab Report' | 'Medical History' | 'Consultation Notes';

export interface PatientRecord {
  id: string;
  patientId: string;
  category: RecordCategory;
  title: string;
  date: string;
  sizeMb: number;
  summary: string;
  findings: string[];
}

export interface RecordShare {
  id: string;
  patientId: string;
  doctorName: string;
  specialty: string;
  permission: 'View Only' | 'View and Download';
  sharedOn: string;
}

export interface Activity {
  id: string;
  kind: 'record' | 'appointment' | 'access' | 'patient';
  title: string;
  detail: string;
  at: string;
  patientId?: string;
}

/** Working hours in minutes after midnight. */
export interface TimeRange {
  from: number;
  to: number;
}

export interface DaySchedule {
  day: string;
  enabled: boolean;
  slots: TimeRange[];
}

export interface Availability {
  /** Monday first. */
  week: DaySchedule[];
  /** Date key of the day marked unavailable ('' = none), so it switches itself off the next day. */
  unavailableOn: string;
  message: string;
  vacation: { enabled: boolean; from: string; to: string };
}

export interface DoctorProfile {
  fullName: string;
  displayName: string;
  specialization: string;
  experience: string;
  hospital: string;
  licenseNumber: string;
  phone: string;
  email: string;
  address: string;
  /** Data URL of an uploaded photo; '' shows the default one. */
  photo: string;
}

export interface DoctorPreferences {
  appointmentReminders: boolean;
  recordAlerts: boolean;
  productUpdates: boolean;
  assistantNotifications: boolean;
  assistantUsesRecords: boolean;
  shareActivity: boolean;
}

export interface AssistantMessage {
  id: string;
  from: 'doctor' | 'assistant';
  text: string;
  bullets?: string[];
  closing?: string;
  /** Name of the report attached to, or summarized by, this message. */
  fileName?: string;
  at: string;
}

/** Everything the doctor dashboard keeps in localStorage. */
export interface DoctorState {
  /** Day the sample appointments were last topped up (see refreshSampleVisits). */
  sampleDay: string;
  patients: DoctorPatient[];
  visits: Visit[];
  records: PatientRecord[];
  shares: RecordShare[];
  activity: Activity[];
  notifications: Notification[];
  availability: Availability;
  profile: DoctorProfile;
  preferences: DoctorPreferences;
  messages: AssistantMessage[];
}
