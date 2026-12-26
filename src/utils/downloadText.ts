import type { MedicalRecord } from '../types/clinic';
import type { DoctorPatient } from '../types/doctor';
import { downloadCsv } from './downloadCsv';

/** Saves a list of records as a CSV file. Pass only records the doctor may download. */
export function downloadRecordList(records: MedicalRecord[], patients: DoctorPatient[]): void {
  const byId = new Map(patients.map((patient) => [patient.id, patient]));
  downloadCsv(
    'medivault-patient-records.csv',
    ['Patient ID', 'Patient', 'Category', 'Title', 'Date', 'Summary'],
    records.map((record) => {
      const patient = byId.get(record.patientId);
      return [
        patient?.pid ?? '',
        patient?.name ?? '',
        record.category,
        record.title,
        record.recordDate,
        record.summary,
      ];
    }),
  );
}
