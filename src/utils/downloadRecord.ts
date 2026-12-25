import type { MedicalRecord } from '../data/mockData';
import { getFile } from './fileStore';

function saveAs(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Downloads the uploaded file, or a text summary for sample records (which have no file).
 * Resolves to false when an uploaded file is no longer available in this browser.
 */
export async function downloadRecord(record: MedicalRecord): Promise<boolean> {
  if (record.uploaded) {
    const file = await getFile(record.id);
    if (!file) return false;
    saveAs(file, file.name);
    return true;
  }
  const text = `${record.title}\n${record.provider} - ${record.date}\n\n${record.summary}\n\n${record.findings.join('\n')}`;
  saveAs(new Blob([text], { type: 'text/plain' }), `${record.title}.txt`);
  return true;
}
