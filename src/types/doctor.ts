import type { Activity, Appointment, CareState, ClinicPatient } from './clinic';

export type {
  Activity,
  Availability,
  ClinicDoctor,
  DaySchedule,
  DoctorDetails,
  MedicalRecord,
  TimeRange,
  VisitType,
} from './clinic';

export type PatientStatus = CareState;
/** An appointment as the doctor dashboard calls it. */
export type Visit = Appointment;
export type ActivityKind = Activity['kind'];

/** A patient as one doctor sees them: who they are, plus this doctor's own notes. */
export interface DoctorPatient extends Pick<
  ClinicPatient,
  'id' | 'pid' | 'name' | 'gender' | 'dateOfBirth' | 'phone' | 'email' | 'address' | 'photo'
> {
  status: PatientStatus;
  conditions: string[];
  summary: string;
  /** Day the doctor first accepted an appointment of this patient; '' = not (yet) their patient. */
  since: string;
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
  /** Name of the file attached to, or answered by, this message. */
  fileName?: string;
  at: string;
}

/** What belongs to one doctor's dashboard only. Everything else is shared (types/clinic.ts). */
export interface DoctorState {
  preferences: DoctorPreferences;
  messages: AssistantMessage[];
}
