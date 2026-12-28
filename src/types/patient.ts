import type { Appointment, ClinicDoctor, RecordRequest, RecordShare } from './clinic';

type DoctorLabel = { doctorName: string; specialty: string; hospital: string };

/** An appointment with the doctor's current details filled in. */
export type AppointmentView = Appointment & DoctorLabel;
/** A sharing permission with the doctor's current details filled in. */
export type SharedAccess = RecordShare & DoctorLabel;
/** A doctor's request for records with the doctor's current details filled in. */
export type RecordRequestView = RecordRequest & DoctorLabel;

export interface DoctorListing extends ClinicDoctor {
  /** First day with a free slot: "Today", "Tomorrow", "In 3 Days" or "Fully booked". */
  availability: string;
  /** Verified by an Admin and not suspended: shown in Find Doctors and bookable. */
  listed: boolean;
}

export interface PatientPreferences {
  /** Off: notifications about appointments are hidden. */
  appointmentReminders: boolean;
  /** Off: notifications about records, sharing and requests are hidden. */
  accessActivity: boolean;
  assistantAccess: boolean;
  emergencyName: string;
  emergencyPhone: string;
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
