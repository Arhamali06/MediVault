import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CardHead, EmptyState } from '../../../components/doctor/ui/Bits';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import { useDoctor } from '../../../context/DoctorStore';
import { useAuth } from '../../../hooks/useAuth';
import {
  AI_DISCLAIMER,
  rejectedRecords,
  summarizeReports,
  type ReportSummary,
} from '../../../services/clinic/summarizer';
import { formatDay } from '../../../utils/schedule';

const WORKING_MS = 1100;

/**
 * Summarizes several reports of one patient. The list holds only records that are shared with this
 * doctor, and the service checks every selected id again right before it reads anything.
 */
export function ReportSummarizer() {
  const doctorId = useAuth().user?.profileId ?? '';
  const { records, patientById, preferences } = useDoctor();
  const [params] = useSearchParams();
  // Links such as ?reports=<id>,<id> preselect reports; ids that are not shared are dropped here.
  const [linked] = useState(() => {
    const ids = (params.get('reports') ?? '').split(',').filter(Boolean);
    const rejected = rejectedRecords(doctorId, ids);
    return { allowed: ids.filter((id) => !rejected.includes(id)), rejected: rejected.length };
  });
  const [patientId, setPatientId] = useState(
    () => records.find((record) => record.id === linked.allowed[0])?.patientId ?? '',
  );
  const [selected, setSelected] = useState<string[]>(linked.allowed);
  const [error, setError] = useState(
    linked.rejected ? 'A report in this link is not shared with you, so it was left out.' : '',
  );
  const [working, setWorking] = useState(false);
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const owners = [...new Set(records.map((record) => record.patientId))].flatMap(
    (id) => patientById(id) ?? [],
  );
  const reports = records
    .filter((record) => record.patientId === patientId)
    .sort((a, b) => b.recordDate.localeCompare(a.recordDate));
  // A finished summary disappears together with the permission for any report in it.
  const shown =
    summary?.recordIds.every((id) => records.some((record) => record.id === id)) && summary;

  const reset = (ids: string[]) => {
    window.clearTimeout(timer.current);
    setWorking(false);
    setSelected(ids);
    setSummary(null);
    setError('');
  };
  const summarize = () => {
    setSummary(null);
    setError('');
    setWorking(true);
    timer.current = window.setTimeout(() => {
      const result = summarizeReports(
        doctorId,
        selected,
        (id) => patientById(id)?.name ?? 'Patient',
      );
      setWorking(false);
      if (result.summary) {
        setSummary(result.summary);
        return;
      }
      setError(result.error);
      setSelected((ids) => ids.filter((id) => !result.rejected.includes(id)));
    }, WORKING_MS);
  };

  return (
    <section className="card d-pad d-summarizer" aria-label="AI Report Summarizer">
      <CardHead
        icon="spark"
        title="AI Report Summarizer"
        text="Select one or more reports that a patient has shared with you."
      />
      {owners.length ? (
        <>
          <div className="d-summary-tools">
            <div className="d-field d-select">
              <Dropdown
                ariaLabel="Patient whose reports to summarize"
                value={patientId}
                options={[
                  { label: 'Choose a patient', value: '' },
                  ...owners.map((patient) => ({
                    label: `${patient.name} (${patient.pid})`,
                    value: patient.id,
                  })),
                ]}
                onChange={(id) => {
                  setPatientId(id);
                  reset([]);
                }}
              />
            </div>
            <button
              type="button"
              className="btn"
              disabled={!selected.length || working || !preferences.assistantUsesRecords}
              onClick={summarize}
            >
              {working ? 'Summarizing...' : `Summarize selected (${selected.length})`}
            </button>
          </div>
          {!preferences.assistantUsesRecords && (
            <p className="booking-hint">
              Turn on "Allow assistant to use record metadata" in Account Settings to use this.
            </p>
          )}
          {reports.length > 0 && (
            <fieldset className="d-reports" aria-label="Shared reports">
              {reports.map((record) => (
                <label key={record.id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(record.id)}
                    onChange={(event) =>
                      reset(
                        event.target.checked
                          ? [...selected, record.id]
                          : selected.filter((id) => id !== record.id),
                      )
                    }
                  />
                  <span>
                    {record.title}
                    <small>
                      {record.category} • {formatDay(record.recordDate)}
                    </small>
                  </span>
                </label>
              ))}
            </fieldset>
          )}
        </>
      ) : (
        <EmptyState text="No patient has shared a report with you yet." />
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div aria-live="polite">
        {shown && (
          <div className="d-report-summary">
            <span className="d-tag wa">Simulated sample output</span>
            <h3>Summary for {shown.patientName}</h3>
            {shown.sections.map((section) => (
              <div key={section.recordId}>
                <h4>{section.title}</h4>
                <small>{section.meta}</small>
                <p>{section.text}</p>
                {section.points.length > 0 && (
                  <ul>
                    {section.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <p className="d-disclaimer">{AI_DISCLAIMER}</p>
    </section>
  );
}
