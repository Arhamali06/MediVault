import type { MedicalRecord } from '../types/clinic';
import type { DoctorPatient } from '../types/doctor';

/** Saves a list of records as a CSV file. Pass only records the doctor may download. */
export function downloadRecordList(records: MedicalRecord[], patients: DoctorPatient[]): void {
  const byId = new Map(patients.map((patient) => [patient.id, patient]));
  const rows = records.map((record) => {
    const patient = byId.get(record.patientId);
    return [
      patient?.pid,
      patient?.name,
      record.category,
      record.title,
      record.recordDate,
      record.summary,
    ]
      .map((value) => {
        const text = String(value ?? '');
        // A leading = + - or @ would run as a formula when the file is opened in a spreadsheet.
        return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
      })
      .join(',');
  });
  const csv = ['Patient ID,Patient,Category,Title,Date,Summary', ...rows].join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'medivault-patient-records.csv';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
