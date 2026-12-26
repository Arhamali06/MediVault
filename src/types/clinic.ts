import type { PatientPhoto } from '../assets/doctor';

/**
 * The shared data of MediVault. Both dashboards read and change this one set of data through
 * services/clinic, so an appointment, a record or a permission exists only once.
 */

export type FileType = 'PDF' | 'JPG' | 'PNG' | 'XLS';
export type RecordStatus = 'Processed' | 'Processing' | 'Failed' | 'Not Processed';

export interface MedicalRecord {
  id: string;
  patientId: string;
  title: string;
  provider: string;
  category: string;
  /** Date on the document itself (date key), chosen by the patient. */
  recordDate: string;
  /** When it was added to MediVault (ISO). Set once and never changed by an edit. */
  uploadedAt: string;
  description: string;
  fileType: FileType;
  fileName: string;
  sizeBytes: number;
  status: RecordStatus;
  summary: string;
  findings: string[];
  /** True when the patient uploaded a file for this record (see utils/fileStore.ts). */
  uploaded: boolean;
}

export type VisitType = 'Consultation' | 'Follow-up' | 'Routine Checkup' | 'Lab Results Review';
export type AppointmentStatus =
  'Requested' | 'Confirmed' | 'Rejected' | 'Cancelled' | 'Completed' | 'No-show';

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  /** Start time such as "09:00 AM". Every appointment lasts 30 minutes. */
  time: string;
  type: VisitType;
  reason: string;
  fee: number | null;
  status: AppointmentStatus;
  createdAt: string;
  /**
   * When the doctor accepted it ('' = never). This is what makes the patient one of the doctor's
   * patients, and it stays set when the appointment is completed or cancelled later.
   */
  acceptedAt: string;
  /** The patient cleared their own list; the doctor's history keeps the appointment. */
  hiddenForPatient: boolean;
}

export type SharePermission = 'View Only' | 'View and Download';

/** Given by a patient only. Being someone's doctor does not create one. */
export interface RecordShare {
  id: string;
  patientId: string;
  doctorId: string;
  recordIds: string[];
  permission: SharePermission;
  expiresAt: string;
  createdAt: string;
  status: 'Active' | 'Revoked';
}

export type RecordRequestStatus = 'Pending' | 'Shared' | 'Declined' | 'Cancelled';

/** A doctor asks a patient for records. Gives no access: only a RecordShare does. */
export interface RecordRequest {
  id: string;
  patientId: string;
  doctorId: string;
  categories: string[];
  detail: string;
  reason: string;
  /** The appointment the records are needed for; '' = none in particular. */
  appointmentId: string;
  status: RecordRequestStatus;
  /** What the patient wrote when declining. */
  reply: string;
  createdAt: string;
}

export type HistoryKind = 'diagnosis' | 'allergy' | 'current-medication' | 'past-medication';

export interface HistoryEntry {
  id: string;
  patientId: string;
  kind: HistoryKind;
  title: string;
  detail: string;
  /** Id of the doctor who verified the entry; '' = entered by the patient, not verified. */
  verifiedBy: string;
  updatedAt: string;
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

export type Verification = 'Pending' | 'Verified' | 'Rejected';

/** What a doctor may change about their own profile. Verification is not part of it. */
export interface DoctorDetails {
  name: string;
  displayName: string;
  specialty: string;
  qualifications: string;
  /** Years of experience. */
  experience: number;
  about: string;
  hospital: string;
  licenseNumber: string;
  phone: string;
  email: string;
  address: string;
  /** Data URL of an uploaded photo; '' shows the default one. */
  photo: string;
}

export interface ClinicDoctor extends DoctorDetails {
  id: string;
  fee: number | null;
  rating: number;
  reviews: number;
  avatar: 'doctor1' | 'doctor2' | 'doctor3' | 'doctor4' | 'ahmed';
  /** Decided by an Admin. No doctor or patient action changes it. */
  verification: Verification;
  schedule: Availability;
}

export interface ClinicPatient {
  id: string;
  /** Patient number shown in the interface, such as "MV-00124". */
  pid: string;
  name: string;
  displayName: string;
  gender: string;
  dateOfBirth: string;
  bloodGroup: string;
  phone: string;
  email: string;
  address: string;
  savedDoctorIds: string[];
  photo?: PatientPhoto;
}

export type CareState = 'Active' | 'Follow-up' | 'Inactive';

/** One doctor's own notes about one patient. Not a medical record of the patient. */
export interface CareNote {
  id: string;
  doctorId: string;
  patientId: string;
  status: CareState;
  conditions: string[];
  summary: string;
}

export type NoticeTopic = 'appointment' | 'record' | 'assistant';

export interface Notice {
  id: string;
  /** Patient or doctor id. */
  userId: string;
  topic: NoticeTopic;
  text: string;
  createdAt: string;
  read: boolean;
  /** Set when it is about a record request, so it can link there. */
  requestId?: string;
}

export interface Activity {
  id: string;
  doctorId: string;
  kind: 'record' | 'appointment' | 'access' | 'patient';
  title: string;
  detail: string;
  at: string;
}

export interface ClinicState {
  /** Day the sample appointments were last topped up (see refreshSampleVisits). */
  sampleDay: string;
  doctors: ClinicDoctor[];
  patients: ClinicPatient[];
  appointments: Appointment[];
  records: MedicalRecord[];
  shares: RecordShare[];
  requests: RecordRequest[];
  history: HistoryEntry[];
  careNotes: CareNote[];
  notices: Notice[];
  activity: Activity[];
}
