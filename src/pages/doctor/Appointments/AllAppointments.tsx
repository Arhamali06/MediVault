import { useState } from 'react';
import { ActionMenu } from '../../../components/doctor/ui/ActionMenu';
import { PatientAvatar } from '../../../components/doctor/ui/Avatars';
import { CardHead, EmptyState, VisitStatusTag } from '../../../components/doctor/ui/Bits';
import { Pagination, paginate } from '../../../components/doctor/ui/Pagination';
import { Icon } from '../../../components/patient/icons/Icon';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import { useDoctor } from '../../../context/DoctorStore';
import { useVisitActions } from '../../../hooks/useVisitActions';
import { byTime, formatDay, statusOf } from '../../../utils/schedule';

const STATUSES = [
  'All statuses',
  'Requested',
  'Confirmed',
  'Completed',
  'Cancelled',
  'Rejected',
  'No-show',
  'Expired',
];
const PAGE_SIZE = 8;

interface AllAppointmentsProps {
  /** Opens the list with only the open requests. */
  pendingOnly?: boolean;
  onBack: () => void;
}

export function AllAppointments({ pendingOnly, onBack }: AllAppointmentsProps) {
  const { visits, patientById } = useDoctor();
  const { menuFor } = useVisitActions();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState(pendingOnly ? 'Requested' : STATUSES[0]);
  const [page, setPage] = useState(1);

  const term = query.trim().toLowerCase();
  const matching = visits
    .filter((visit) => {
      const patient = patientById(visit.patientId);
      return (
        (status === STATUSES[0] || statusOf(visit) === status) &&
        `${patient?.name} ${patient?.pid} ${visit.type} ${visit.reason} ${formatDay(visit.date)}`
          .toLowerCase()
          .includes(term)
      );
    })
    .sort((a, b) => byTime(b, a));
  const { current, rows } = paginate(matching, page, PAGE_SIZE);

  return (
    <div className="d-card d-pad">
      <CardHead icon="list" title="All Appointments" text="Past, upcoming and requested visits.">
        <button type="button" className="va" onClick={onBack}>
          <Icon name="left" /> Back
        </button>
      </CardHead>
      <div className="d-filter-row">
        <label className="d-field">
          <Icon name="search" />
          <input
            aria-label="Search appointments"
            placeholder="Search by patient, visit type or date..."
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <div className="d-field d-select">
          <Dropdown
            ariaLabel="Status"
            value={status}
            options={STATUSES.map((value) => ({ label: value, value }))}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          />
        </div>
      </div>
      {rows.length ? (
        <ul className="d-visits">
          {rows.map((visit) => {
            const patient = patientById(visit.patientId);
            return (
              patient && (
                <li className="d-visit compact" key={visit.id}>
                  <PatientAvatar patient={patient} size={44} />
                  <div className="d-visit-who">
                    <b>{patient.name}</b>
                    <small>Patient ID: {patient.pid}</small>
                  </div>
                  <div className="d-visit-when">
                    <span>
                      <Icon name="cal" /> {formatDay(visit.date)} • {visit.time}
                    </span>
                    <span>
                      <Icon name="steth" /> {visit.type}
                    </span>
                    {visit.reason && <span className="d-reason">Reason: {visit.reason}</span>}
                  </div>
                  <VisitStatusTag visit={visit} />
                  <div className="d-visit-actions">
                    <ActionMenu label={`Actions for ${patient.name}`} items={menuFor(visit)} />
                  </div>
                </li>
              )
            );
          })}
        </ul>
      ) : (
        <EmptyState text="No appointments match these filters." />
      )}
      <Pagination
        page={current}
        pageSize={PAGE_SIZE}
        total={matching.length}
        noun="appointments"
        onChange={setPage}
      />
    </div>
  );
}
