import type { DoctorPatient, PatientRecord } from '../types/doctor';
import { formatDay } from './schedule';

function downloadText(fileName: string, text: string, type = 'text/plain'): void {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadPatientRecord(record: PatientRecord, patient: DoctorPatient): void {
  downloadText(
    `${patient.pid} ${record.title}.txt`.replace(/[\\/:*?"<>|]/g, ''),
    [
      `${record.title} (${record.category})`,
      `Patient: ${patient.name}, ${patient.pid}`,
      `Date: ${formatDay(record.date)}`,
      '',
      record.summary,
      ...record.findings.map((finding) => `- ${finding}`),
    ].join('\r\n'),
  );
}

export function downloadRecordList(records: PatientRecord[], patients: DoctorPatient[]): void {
  const byId = new Map(patients.map((patient) => [patient.id, patient]));
  const rows = records.map((record) => {
    const patient = byId.get(record.patientId);
    return [patient?.pid, patient?.name, record.category, record.title, record.date, record.summary]
      .map((value) => {
        const text = String(value ?? '');
        // A leading = + - or @ would run as a formula when the file is opened in a spreadsheet.
        return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
      })
      .join(',');
  });
  downloadText(
    'medivault-patient-records.csv',
    ['Patient ID,Patient,Category,Title,Date,Summary', ...rows].join('\r\n'),
    'text/csv',
  );
}
