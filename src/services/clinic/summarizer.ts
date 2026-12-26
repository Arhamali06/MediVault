import { showDay } from '../../utils/dates';
import { authorizeRecord } from './access';

/** Simulated AI Report Summarizer. No AI service is connected; the text comes from the record itself. */

export const AI_DISCLAIMER =
  'AI-generated summaries are for informational assistance only and do not replace professional clinical judgement.';

export interface ReportSummary {
  recordIds: string[];
  patientName: string;
  sections: { recordId: string; title: string; meta: string; text: string; points: string[] }[];
}

export type SummaryResult =
  { summary: ReportSummary; error: null } | { summary: null; error: string; rejected: string[] };

/** Ids the doctor may not (or no longer) open, according to the current data. */
export const rejectedRecords = (doctorId: string, recordIds: string[]): string[] =>
  recordIds.filter((id) => !authorizeRecord(doctorId, id));

/**
 * Checks every record against the current permissions right before it is read. If one of them is not
 * allowed, nothing is summarized and no detail of that record is mentioned.
 */
export function summarizeReports(
  doctorId: string,
  recordIds: string[],
  nameOf: (patientId: string) => string,
): SummaryResult {
  const ids = [...new Set(recordIds)];
  const fail = (error: string, rejected: string[] = []): SummaryResult => ({
    summary: null,
    error,
    rejected,
  });
  if (!ids.length) return fail('Select at least one report.');
  const rejected = rejectedRecords(doctorId, ids);
  if (rejected.length) {
    return fail(
      `${rejected.length === 1 ? 'One report is' : `${rejected.length} reports are`} not shared with you (any more), so nothing was summarized. Check your selection and try again.`,
      rejected,
    );
  }
  const records = ids.flatMap((id) => authorizeRecord(doctorId, id)?.record ?? []);
  if (new Set(records.map((record) => record.patientId)).size > 1) {
    return fail('Choose reports of one patient at a time.');
  }
  return {
    error: null,
    summary: {
      recordIds: ids,
      patientName: nameOf(records[0].patientId),
      sections: [...records]
        .sort((a, b) => b.recordDate.localeCompare(a.recordDate))
        .map((record) => ({
          recordId: record.id,
          title: record.title,
          meta: `${record.category} • ${showDay(record.recordDate)}`,
          text: record.uploaded
            ? `${record.description || 'The patient added no description.'} The contents of the uploaded file were not read.`
            : record.summary,
          points: record.findings,
        })),
    },
  };
}
