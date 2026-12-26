import type { Appointment, ClinicDoctor, RecordShare } from './clinic';

type DoctorLabel = { doctorName: string; specialty: string; hospital: string };

/** An appointment with the doctor's current details filled in. */
export type AppointmentView = Appointment & DoctorLabel;
/** A sharing permission with the doctor's current details filled in. */
export type SharedAccess = RecordShare & DoctorLabel;

export interface DoctorListing extends ClinicDoctor {
  /** First day with a free slot: "Today", "Tomorrow", "In 3 Days" or "Fully booked". */
  availability: string;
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
