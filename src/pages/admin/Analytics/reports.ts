import { AUDIT_CATEGORIES, AUDIT_KINDS } from '../../../data/adminOptions';
import { applicationStatusOf } from '../../../services/clinic/adminView';
import type { AdminDoctor, AdminPatient, AdminVisit } from '../../../types/admin';
import type { AuditEntry, AuditKind } from '../../../types/clinic';
import {
  bucketsOf,
  countIn,
  dayOf,
  inRange,
  totalAt,
  type DateRange,
  type Unit,
} from '../../../utils/analytics';
import { formatDay } from '../../../utils/schedule';
import { accountSlices, verificationSlices, visitSlices } from './slices';

export type ReportKind = 'users' | 'appointments' | 'verification' | 'activity';

export interface Report {
  title: string;
  summary: [label: string, value: number][];
  header: string[];
  rows: (string | number)[][];
}

interface ReportData {
  patients: AdminPatient[];
  doctors: AdminDoctor[];
  visits: AdminVisit[];
  audit: AuditEntry[];
}

/** The figures of a report for a period. Contains counts and account data, never medical data. */
export function createReport(
  kind: ReportKind,
  data: ReportData,
  range: DateRange,
  unit: Unit,
): Report {
  const buckets = bucketsOf(range, unit);
  const { patients, doctors, visits, audit } = data;
  const names = buckets.map(({ label, from }) =>
    unit === 'month' ? `${label.slice(0, 3)} ${from.slice(0, 4)}` : label,
  );

  if (kind === 'users') {
    const patientDays = patients.map((item) => dayOf(item.registeredAt));
    const doctorDays = doctors.map((item) => dayOf(item.registeredAt));
    const newPatients = countIn(patientDays, buckets);
    const newDoctors = countIn(doctorDays, buckets);
    const total = totalAt([...patientDays, ...doctorDays], buckets);
    return {
      title: 'User Statistics Report',
      summary: [
        ['Patients now', patients.length],
        ['Doctors now', doctors.length],
        ...accountSlices([...patients, ...doctors]).map<[string, number]>((slice) => [
          `${slice.label} accounts now`,
          slice.value,
        ]),
      ],
      header: ['Period', 'New patients', 'New doctors', 'All users at the end'],
      rows: names.map((name, i) => [name, newPatients[i], newDoctors[i], total[i]]),
    };
  }
  if (kind === 'appointments') {
    const booked = visits.filter((visit) => inRange(dayOf(visit.bookedAt), range));
    const slices = visitSlices(booked);
    return {
      title: 'Appointment Statistics Report',
      summary: [
        ['Booked in this period', booked.length],
        ...slices.map<[string, number]>((slice) => [slice.label, slice.value]),
      ],
      header: ['Booked in', 'Total', ...slices.map((slice) => slice.label)],
      rows: names.map((name, i) => {
        const part = booked.filter((visit) => inRange(dayOf(visit.bookedAt), buckets[i]));
        return [name, part.length, ...visitSlices(part).map((slice) => slice.value)];
      }),
    };
  }
  if (kind === 'verification') {
    const applied = doctors
      .filter((doctor) => inRange(dayOf(doctor.application.submittedAt), range))
      .sort((a, b) => b.application.submittedAt.localeCompare(a.application.submittedAt));
    return {
      title: 'Doctor Verification Report',
      summary: [
        ['Applications in this period', applied.length],
        ...verificationSlices(applied).map<[string, number]>((slice) => [slice.label, slice.value]),
      ],
      header: ['Doctor', 'Specialization', 'License', 'Submitted', 'Status', 'Reviewed'],
      rows: applied.map((doctor) => [
        doctor.name,
        doctor.specialty,
        doctor.licenseNumber,
        formatDay(dayOf(doctor.application.submittedAt)),
        applicationStatusOf(doctor),
        doctor.application.reviewedAt ? formatDay(dayOf(doctor.application.reviewedAt)) : '-',
      ]),
    };
  }
  const entries = audit.filter((entry) => inRange(dayOf(entry.at), range));
  const kinds = Object.keys(AUDIT_KINDS) as AuditKind[];
  return {
    title: 'Platform Activity Report',
    summary: AUDIT_CATEGORIES.map((category) => [
      category,
      entries.filter((entry) => AUDIT_KINDS[entry.kind].category === category).length,
    ]),
    header: ['Category', 'Activity', 'Number'],
    rows: kinds.map((item) => [
      AUDIT_KINDS[item].category,
      AUDIT_KINDS[item].title,
      entries.filter((entry) => entry.kind === item).length,
    ]),
  };
}
