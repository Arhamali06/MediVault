type Cell = string | number;

function toCell(value: Cell): string {
  const text = String(value);
  // Text with a leading = + - or @ would run as a formula when the file is opened in a spreadsheet.
  const safe = typeof value === 'string' && /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Saves a table as a CSV file. */
export function downloadCsv(fileName: string, header: string[], rows: Cell[][]): void {
  const csv = [header, ...rows].map((row) => row.map(toCell).join(',')).join('\r\n');
  // The byte order mark makes Excel read the file as UTF-8.
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
