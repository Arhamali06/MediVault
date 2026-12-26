import type {
  AccountStatus,
  AdminDoctor,
  AdminPatient,
  AdminVisit,
  ApplicationStatus,
  VisitStatus,
} from '../../types/admin';
import type { Account, ClinicState } from '../../types/clinic';
import { statusOf } from '../../utils/careStatus';
import { doctorPhoto } from '../../utils/doctorPhoto';

/** Turns the shared data into what an Admin may see. Medical data is never copied. */

export const INACTIVE_AFTER_DAYS = 90;

export function accountStatusOf({ status, registeredAt, lastLoginAt }: Account): AccountStatus {
  if (status === 'Suspended') return 'Suspended';
  const days = (Date.now() - new Date(lastLoginAt || registeredAt).getTime()) / 864e5;
  return days > INACTIVE_AFTER_DAYS ? 'Inactive' : 'Active';
}

export const applicationStatusOf = (doctor: AdminDoctor): ApplicationStatus =>
  doctor.verification === 'Verified'
    ? 'Approved'
    : doctor.verification === 'Rejected'
      ? 'Rejected'
      : doctor.application.stage;

const VISIT_LABEL: Partial<Record<ReturnType<typeof statusOf>, VisitStatus>> = {
  Requested: 'Pending',
  Confirmed: 'Accepted',
};

const codeOf = (id: string): string =>
  `APT-${id
    .replace(/^[a-z]+-/, '')
    .replace(/-/g, '')
    .slice(-6)
    .padStart(6, '0')
    .toUpperCase()}`;

export interface AdminView {
  patients: AdminPatient[];
  doctors: AdminDoctor[];
  visits: AdminVisit[];
}

export function adminView(state: ClinicState): AdminView {
  const accounts = new Map(state.accounts.map((item) => [item.id, item]));
  const applications = new Map(state.applications.map((item) => [item.id, item]));
  const accountFields = (id: string) => {
    const account = accounts.get(id)!; // persistence.ts gives everybody one
    const { registeredAt, lastLoginAt } = account;
    return { status: accountStatusOf(account), registeredAt, lastLoginAt };
  };
  const patients = state.patients.map<AdminPatient>((item) => ({
    id: item.id,
    role: 'Patient',
    pid: item.pid,
    name: item.name,
    email: item.email,
    phone: item.phone,
    address: item.address,
    gender: item.gender,
    dateOfBirth: item.dateOfBirth,
    ...(item.photo && { photo: item.photo }),
    ...accountFields(item.id),
  }));
  const doctors = state.doctors.map<AdminDoctor>((item) => ({
    id: item.id,
    role: 'Doctor',
    name: item.name,
    email: item.email,
    phone: item.phone,
    address: item.address,
    specialty: item.specialty,
    qualifications: item.qualifications,
    experience: item.experience,
    about: item.about,
    hospital: item.hospital,
    licenseNumber: item.licenseNumber,
    verification: item.verification,
    application: applications.get(item.id)!,
    image: doctorPhoto(item),
    ...accountFields(item.id),
  }));
  const patientNames = new Map(patients.map((item) => [item.id, item.name]));
  const doctorsById = new Map(doctors.map((item) => [item.id, item]));
  const visits = state.appointments.map<AdminVisit>((item) => {
    const status = statusOf(item);
    const doctor = doctorsById.get(item.doctorId);
    return {
      id: item.id,
      code: codeOf(item.id),
      patientId: item.patientId,
      patientName: patientNames.get(item.patientId) ?? 'Unknown patient',
      doctorId: item.doctorId,
      doctorName: doctor?.name ?? 'Unknown doctor',
      specialty: doctor?.specialty ?? '',
      date: item.date,
      time: item.time,
      bookedAt: item.createdAt,
      acceptedAt: item.acceptedAt,
      status: VISIT_LABEL[status] ?? (status as VisitStatus),
    };
  });
  return { patients, doctors, visits };
}
