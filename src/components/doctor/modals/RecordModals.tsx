import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDoctor } from '../../../context/DoctorStore';
import { DOCTOR_ROUTES } from '../../../routes/paths';
import type { RecordShare } from '../../../types/doctor';
import { downloadPatientRecord } from '../../../utils/downloadText';
import { formatDay } from '../../../utils/schedule';
import { Icon } from '../../patient/icons/Icon';
import { Dropdown } from '../../patient/ui/Dropdown';
import { Modal } from '../../patient/ui/Modal';

export function RecordModal({ id }: { id: string }) {
  const { records, patientById, askAboutRecord, typing, closeModal, openModal, notify } =
    useDoctor();
  const navigate = useNavigate();
  const record = records.find((item) => item.id === id);
  const patient = record && patientById(record.patientId);
  if (!record || !patient) return null;

  return (
    <Modal title={record.title} onClose={closeModal}>
      <p className="m-meta">
        {patient.name} ({patient.pid}) • {record.category} • {formatDay(record.date)} •{' '}
        {record.sizeMb} MB
      </p>
      <p className="m-text">{record.summary}</p>
      <div className="d-findings">
        <b>Findings</b>
        <ul className="m-list">
          {record.findings.map((finding) => (
            <li key={finding}>{finding}</li>
          ))}
        </ul>
      </div>
      <div className="m-actions d-wrap">
        <button
          type="button"
          className="m-btn"
          onClick={() => openModal({ kind: 'share', patientId: patient.id })}
        >
          Share access
        </button>
        <button
          type="button"
          className="m-btn"
          disabled={typing}
          onClick={() => {
            closeModal();
            navigate(DOCTOR_ROUTES.assistant);
            askAboutRecord(record.id);
          }}
        >
          Summarize with AI
        </button>
        <button
          type="button"
          className="m-btn primary"
          onClick={() => {
            downloadPatientRecord(record, patient);
            notify('Record downloaded.');
          }}
        >
          Download
        </button>
      </div>
    </Modal>
  );
}

const COLLEAGUES = [
  { name: 'Dr. Sarah Ahmed', specialty: 'Endocrinologist' },
  { name: 'Dr. Usman Malik', specialty: 'General Physician' },
  { name: 'Dr. Sana Khan', specialty: 'Cardiologist' },
  { name: 'Dr. Ayesha Rauf', specialty: 'Dermatologist' },
  { name: 'Dr. Hamza Butt', specialty: 'Orthopedic' },
];
const PERMISSIONS: RecordShare['permission'][] = ['View Only', 'View and Download'];

export function ShareModal({ patientId }: { patientId: string }) {
  const { patientById, addShare, closeModal, notify } = useDoctor();
  const [doctorName, setDoctorName] = useState(COLLEAGUES[0].name);
  const [permission, setPermission] = useState(PERMISSIONS[0]);
  const patient = patientById(patientId);
  if (!patient) return null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const colleague = COLLEAGUES.find((item) => item.name === doctorName) ?? COLLEAGUES[0];
    const result = addShare({
      patientId,
      doctorName: colleague.name,
      specialty: colleague.specialty,
      permission,
    });
    closeModal();
    notify(
      result === 'added'
        ? `Records shared with ${colleague.name}.`
        : `${colleague.name} already had access. The permission was updated.`,
    );
  };

  return (
    <Modal title={`Share records of ${patient.name}`} onClose={closeModal}>
      <form onSubmit={submit}>
        <p className="d-note">
          <Icon name="info" />
          Sharing is simulated in this browser. No other doctor receives anything.
        </p>
        <div className="m-field">
          <span>Doctor</span>
          <Dropdown
            className="dropdown-modal"
            ariaLabel="Doctor"
            value={doctorName}
            options={COLLEAGUES.map(({ name, specialty }) => ({
              label: `${name}, ${specialty}`,
              value: name,
            }))}
            onChange={setDoctorName}
          />
        </div>
        <div className="m-field">
          <span>Permission</span>
          <Dropdown
            className="dropdown-modal"
            ariaLabel="Permission"
            value={permission}
            options={PERMISSIONS.map((value) => ({ label: value, value }))}
            onChange={(value) => setPermission(value as RecordShare['permission'])}
          />
        </div>
        <div className="m-actions">
          <button type="button" className="m-btn" onClick={closeModal}>
            Cancel
          </button>
          <button type="submit" className="m-btn primary">
            Share access
          </button>
        </div>
      </form>
    </Modal>
  );
}
