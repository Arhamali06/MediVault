import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PatientAvatar } from '../../../components/doctor/ui/Avatars';
import { PatientStatusTag } from '../../../components/doctor/ui/Bits';
import { RecordRequests } from '../../../components/doctor/ui/RecordRequests';
import { SharedHistory } from '../../../components/doctor/ui/SharedHistory';
import { Timeline } from '../../../components/doctor/ui/Timeline';
import { Icon } from '../../../components/patient/icons/Icon';
import type { IconName } from '../../../components/patient/icons/iconNames';
import { useDoctor } from '../../../context/DoctorStore';
import { DOCTOR_ROUTES } from '../../../routes/paths';
import type { DoctorPatient } from '../../../types/doctor';
import { requestStatusOf } from '../../../utils/careStatus';
import { ageOf, byTime, formatDay, statusOf } from '../../../utils/schedule';

type Tab = 'profile' | 'history' | 'records';
const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'profile', label: 'Patient Profile', icon: 'person' },
  { id: 'history', label: 'Medical History', icon: 'hist' },
  { id: 'records', label: 'Recent Records', icon: 'folder' },
];

export function PatientPanel({ patient }: { patient: DoctorPatient }) {
  const navigate = useNavigate();
  const { records, requests, visits, openModal } = useDoctor();
  const [tab, setTab] = useState<Tab>('profile');
  const own = records
    .filter((record) => record.patientId === patient.id)
    .sort((a, b) => b.recordDate.localeCompare(a.recordDate));
  const past = visits
    .filter((visit) => visit.patientId === patient.id && statusOf(visit) === 'Completed')
    .sort((a, b) => byTime(b, a));

  const waiting = requests.some(
    (item) => item.patientId === patient.id && requestStatusOf(item, visits) === 'Pending',
  );
  const askForRecords = () => {
    setTab('records');
    if (!waiting) openModal({ kind: 'request-records', patientId: patient.id });
  };

  return (
    <aside className="card d-panel" id="patient-panel" aria-label={`Profile of ${patient.name}`}>
      <div className="d-tabs small" role="tablist" aria-label="Patient details">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={tab === item.id ? 'on' : undefined}
            onClick={() => setTab(item.id)}
          >
            <Icon name={item.icon} /> {item.label}
          </button>
        ))}
      </div>
      <div className="d-panel-person">
        <PatientAvatar patient={patient} size={112} />
        <div>
          <h2>
            {patient.name} <PatientStatusTag status={patient.status} />
          </h2>
          <p>PID: {patient.pid}</p>
          <p>
            <Icon name="cal" /> {ageOf(patient.dateOfBirth)} Years • {patient.gender}
          </p>
          <p>
            <Icon name="pin" /> {patient.address || '-'}
          </p>
        </div>
      </div>

      {tab === 'profile' && (
        <>
          <div className="d-block">
            <h3>Contact Information</h3>
            <p>
              <Icon name="phone" />{' '}
              <a href={`tel:${patient.phone.replace(/\s/g, '')}`}>{patient.phone}</a>
            </p>
            <p>
              <Icon name="mail" /> <a href={`mailto:${patient.email}`}>{patient.email}</a>
            </p>
          </div>
          <div className="d-block">
            <Timeline patientId={patient.id} />
          </div>
        </>
      )}
      {tab === 'history' && (
        <>
          <SharedHistory patientId={patient.id} />
          <div className="d-block">
            <h3>Conditions (your notes)</h3>
            <div className="d-chips">
              {patient.conditions.map((item) => (
                <span key={item}>{item}</span>
              ))}
              {!patient.conditions.length && 'None recorded'}
            </div>
            <p className="d-summary">{patient.summary}</p>
          </div>
          <div className="d-block">
            <h3>Past Visits</h3>
            {past.slice(0, 5).map((visit) => (
              <p key={visit.id}>
                <Icon name="steth" /> {formatDay(visit.date)} – {visit.type}
              </p>
            ))}
            {!past.length && <p>No visits recorded yet.</p>}
          </div>
        </>
      )}
      {tab === 'records' && (
        <>
          <div className="d-block">
            <h3>Records shared with you</h3>
            <div className="d-mini-records">
              {own.slice(0, 5).map((record) => (
                <button
                  key={record.id}
                  type="button"
                  onClick={() => openModal({ kind: 'record', id: record.id })}
                >
                  <Icon name="file" />
                  <span>
                    <b>{record.title}</b>
                    <small>
                      {record.category} • {formatDay(record.recordDate)}
                    </small>
                  </span>
                  <Icon name="chv" />
                </button>
              ))}
            </div>
            {!own.length && <p>This patient has not shared any records with you.</p>}
          </div>
          <RecordRequests patientId={patient.id} />
        </>
      )}

      <div className="d-panel-actions">
        <button
          type="button"
          className="d-outline"
          onClick={() => openModal({ kind: 'book', patientId: patient.id })}
        >
          <Icon name="cal" /> Book Appointment
        </button>
        {tab !== 'records' && (
          <button type="button" className="d-outline d-ask" onClick={askForRecords}>
            <Icon name="file" /> {waiting ? 'View Record Request' : 'Request Records'}
          </button>
        )}
        <button
          type="button"
          className="btn"
          onClick={() => navigate(`${DOCTOR_ROUTES.records}?patient=${patient.id}`)}
        >
          <Icon name="folder" /> View Records
        </button>
      </div>
    </aside>
  );
}
