import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ActionMenu, type MenuItem } from '../../../components/doctor/ui/ActionMenu';
import { PatientAvatar } from '../../../components/doctor/ui/Avatars';
import {
  Banner,
  BannerIcon,
  EmptyState,
  PatientStatusTag,
} from '../../../components/doctor/ui/Bits';
import { Pagination, paginate } from '../../../components/doctor/ui/Pagination';
import { Icon } from '../../../components/patient/icons/Icon';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import { useDoctor } from '../../../context/DoctorStore';
import { DOCTOR_ROUTES } from '../../../routes/paths';
import type { DoctorPatient } from '../../../types/doctor';
import { ageOf, formatDay, lastVisitOf, nextVisitOf } from '../../../utils/schedule';
import { PatientPanel } from './PatientPanel';

const PAGE_SIZE = 6;
const ALL_PATIENTS = 'All Patients';
const ALL_CONDITIONS = 'All Conditions';

export default function PatientsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { patients, visits, saveNote, openModal, notify } = useDoctor();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState(ALL_PATIENTS);
  const [condition, setCondition] = useState(ALL_CONDITIONS);
  const [page, setPage] = useState(1);

  const term = query.trim().toLowerCase();
  const matching = patients.filter(
    (patient) =>
      (status === ALL_PATIENTS || patient.status === status) &&
      (condition === ALL_CONDITIONS || patient.conditions.includes(condition)) &&
      `${patient.name} ${patient.pid} ${patient.conditions.join(' ')}`.toLowerCase().includes(term),
  );
  const { current, rows } = paginate(matching, page, PAGE_SIZE);
  // Only My Patients: an id of anybody else in the address is ignored.
  const requested = params.get('patient');
  const selected = patients.find((patient) => patient.id === requested) ?? rows[0];
  const conditions = [...new Set(patients.flatMap((patient) => patient.conditions))].sort();

  const select = (patient: DoctorPatient) => {
    setParams({ patient: patient.id }, { replace: true, preventScrollReset: true });
    // On narrow screens the profile is below the table, so bring it into view.
    if (window.matchMedia('(max-width: 1100px)').matches) {
      document.getElementById('patient-panel')?.scrollIntoView({ behavior: 'smooth' });
    }
  };
  const filter = (apply: () => void) => {
    apply();
    setPage(1);
    setParams({}, { replace: true, preventScrollReset: true });
  };

  const menuFor = (patient: DoctorPatient): MenuItem[] => {
    const nextStatus = patient.status === 'Inactive' ? 'Active' : 'Inactive';
    return [
      {
        label: 'View records',
        icon: 'folder',
        onSelect: () => navigate(`${DOCTOR_ROUTES.records}?patient=${patient.id}`),
      },
      {
        label: 'Book appointment',
        icon: 'cal',
        onSelect: () => openModal({ kind: 'book', patientId: patient.id }),
      },
      {
        label: 'Edit my notes',
        icon: 'pen',
        onSelect: () => openModal({ kind: 'patient-form', id: patient.id }),
      },
      {
        label: `Mark as ${nextStatus.toLowerCase()}`,
        icon: nextStatus === 'Active' ? 'okc' : 'ban',
        onSelect: () => {
          notify(
            saveNote(patient.id, { status: nextStatus }) ??
              `${patient.name} is now ${nextStatus.toLowerCase()}.`,
          );
        },
      },
    ];
  };

  return (
    <>
      <Banner
        heading
        icon={<BannerIcon name="users" />}
        title="My Patients"
        text="People whose appointment request you accepted."
      >
        <div className="d-total">
          <Icon name="users" />
          <span>
            Total Patients
            <b>{patients.length}</b>
          </span>
        </div>
      </Banner>

      <section className="d-filters">
        <label className="d-field">
          <Icon name="search" />
          <input
            aria-label="Search patients"
            placeholder="Search patients by name, ID or condition..."
            value={query}
            onChange={(event) => filter(() => setQuery(event.target.value))}
          />
        </label>
        <div className="d-field d-select">
          <Dropdown
            ariaLabel="Patient status"
            value={status}
            options={[ALL_PATIENTS, 'Active', 'Follow-up', 'Inactive'].map((value) => ({
              label: value,
              value,
            }))}
            onChange={(value) => filter(() => setStatus(value))}
          />
        </div>
        <div className="d-field d-select">
          <Dropdown
            ariaLabel="Condition"
            value={condition}
            options={[ALL_CONDITIONS, ...conditions].map((value) => ({ label: value, value }))}
            onChange={(value) => filter(() => setCondition(value))}
          />
        </div>
      </section>

      <section className="d-side-grid wide-side">
        <div className="card d-table-card">
          <div className="d-table-wrap">
            <table className="d-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Age / Gender</th>
                  <th>Last Visit</th>
                  <th>Next Appointment</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((patient) => {
                  const next = nextVisitOf(patient.id, visits);
                  return (
                    <tr key={patient.id} className={patient === selected ? 'on' : undefined}>
                      <td>
                        <div className="d-cell-person">
                          <PatientAvatar patient={patient} size={52} />
                          <span>
                            <b>{patient.name}</b>
                            <small>PID: {patient.pid}</small>
                          </span>
                        </div>
                      </td>
                      <td data-label="Age / Gender">
                        {ageOf(patient.dateOfBirth)} • {patient.gender}
                      </td>
                      <td data-label="Last visit">{formatDay(lastVisitOf(patient.id, visits))}</td>
                      <td data-label="Next appointment">
                        {next ? (
                          <>
                            {formatDay(next.date)}
                            <br />
                            {next.time}
                          </>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td data-label="Status">
                        <PatientStatusTag status={patient.status} />
                      </td>
                      <td>
                        <div className="d-cell-actions">
                          <button type="button" className="d-plain" onClick={() => select(patient)}>
                            <Icon name="eye" /> View Profile
                          </button>
                          <ActionMenu
                            label={`More actions for ${patient.name}`}
                            items={menuFor(patient)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!rows.length && (
            <EmptyState
              text={
                patients.length
                  ? 'No patients match these filters.'
                  : 'No patients yet. Accept an appointment request to add the first one.'
              }
            >
              <button
                type="button"
                className="va"
                onClick={() =>
                  filter(() => {
                    setQuery('');
                    setStatus(ALL_PATIENTS);
                    setCondition(ALL_CONDITIONS);
                  })
                }
              >
                Clear filters
              </button>
            </EmptyState>
          )}
          <Pagination
            page={current}
            pageSize={PAGE_SIZE}
            total={matching.length}
            noun="patients"
            onChange={(next) => {
              setPage(next);
              setParams({}, { replace: true, preventScrollReset: true });
            }}
          />
        </div>
        {selected && <PatientPanel key={selected.id} patient={selected} />}
      </section>
    </>
  );
}
