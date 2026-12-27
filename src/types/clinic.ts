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
  /** Ids of records; MEDICAL_HISTORY (utils/careStatus.ts) stands for the patient's medical history. */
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
  /** Sample portrait; 'none' shows the initials. */
  avatar: 'doctor1' | 'doctor2' | 'doctor3' | 'doctor4' | 'ahmed' | 'none';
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

/** What an Admin may do with an account. Separate from a doctor's verification. */
export type AccountState = 'Active' | 'Suspended';

/** The account of a patient or doctor. Its id is the id of that person. */
export interface Account {
  id: string;
  status: AccountState;
  registeredAt: string;
  /** '' = never signed in. */
  lastLoginAt: string;
}

export type DocumentKind =
  | 'CNIC front'
  | 'CNIC back'
  | 'Medical license'
  | 'Degree certificate'
  | 'Specialization certificate'
  | 'Experience letter';

export interface DoctorDocument {
  kind: DocumentKind;
  fileName: string;
  /** Where the file is kept (utils/fileStore.ts); '' = a sample without a file. */
  fileId: string;
}

/** Personal details of an applicant. Kept apart from ClinicDoctor, which patients can see. */
export interface ApplicantDetails {
  cnic: string;
  dateOfBirth: string;
  gender: string;
  college: string;
  graduationYear: string;
  licenseExpiry: string;
}

export type CheckId = 'identity' | 'license' | 'degree' | 'register';

/** What a doctor handed in to be verified. Its id is the doctor's id. The result is ClinicDoctor.verification. */
export interface DoctorApplication {
  id: string;
  submittedAt: string;
  /** Opening a new application moves it to "Under Review". "Changes Requested" waits for the doctor. */
  stage: 'New' | 'Under Review' | 'Changes Requested';
  /** When it was approved or rejected; '' = not decided. */
  reviewedAt: string;
  /** Why it was rejected, or what the doctor has to change; '' otherwise. */
  reason: string;
  /** Last time the doctor sent corrected documents; '' = never. */
  updatedAt: string;
  details: ApplicantDetails;
  documents: DoctorDocument[];
  /** Documents the doctor has to send again. */
  requested: DocumentKind[];
  /** What the Admin has confirmed so far. */
  checks: CheckId[];
}

export type AuditKind =
  | 'patient-registered'
  | 'doctor-registered'
  | 'review-started'
  | 'doctor-approved'
  | 'doctor-rejected'
  | 'review-reopened'
  | 'changes-requested'
  | 'documents-updated'
  | 'account-suspended'
  | 'account-reactivated'
  | 'account-edited'
  | 'sign-in-blocked'
  | 'appointment-requested'
  | 'appointment-accepted'
  | 'appointment-moved'
  | 'appointment-rejected'
  | 'appointment-cancelled'
  | 'appointment-completed'
  | 'access-requested'
  | 'access-granted'
  | 'access-declined'
  | 'access-ended';

/** One line of the audit log. Never holds the title or content of a medical record. */
export interface AuditEntry {
  id: string;
  kind: AuditKind;
  detail: string;
  /** Who did it: the id of a patient, a doctor or the Admin. */
  actorId: string;
  /** The other person it is about ('' = nobody else). */
  userId: string;
  at: string;
}

export type AdminTopic = 'verification' | 'user' | 'security' | 'platform';

export interface AdminNotice {
  id: string;
  topic: AdminTopic;
  title: string;
  text: string;
  /** The person it is about ('' = nobody). */
  userId: string;
  createdAt: string;
  read: boolean;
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
  accounts: Account[];
  applications: DoctorApplication[];
  audit: AuditEntry[];
  adminNotices: AdminNotice[];
}
