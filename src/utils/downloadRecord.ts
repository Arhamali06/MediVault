import type { MedicalRecord } from '../types/clinic';
import { showDay } from './dates';
import { getFile } from './fileStore';

function saveAs(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Saves the uploaded file, or a text summary for sample records (which have no file). */
export function saveRecord(record: MedicalRecord, file: File | null, patient = ''): void {
  if (file) {
    saveAs(file, file.name);
    return;
  }
  const lines = [
    record.title,
    ...(patient ? [`Patient: ${patient}`] : []),
    `${record.provider} - ${showDay(record.recordDate)}`,
    '',
    record.summary,
    '',
    ...record.findings.map((finding) => `- ${finding}`),
  ];
  saveAs(
    new Blob([lines.join('\r\n')], { type: 'text/plain' }),
    `${record.title}.txt`.replace(/[\\/:*?"<>|]/g, ''),
  );
}

/**
 * Downloads one of the patient's own records. Doctors use downloadForDoctor (services/clinic/access).
 * Resolves to false when an uploaded file is no longer available in this browser.
 */
export async function downloadRecord(record: MedicalRecord): Promise<boolean> {
  const file = record.uploaded ? await getFile(record.id) : null;
  if (record.uploaded && !file) return false;
  saveRecord(record, file);
  return true;
}
