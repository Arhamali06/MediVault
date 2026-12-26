import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../../context/AppStore';
import { Dropdown } from '../ui/Dropdown';
import { Modal } from '../ui/Modal';
import { VerificationBadge } from '../ui/VerificationBadge';
import { ProfileForm } from '../profile/ProfileForm';
import { PATIENT_ROUTES } from '../../../routes/paths';
import { useStoredFile } from '../../../hooks/useStoredFile';
import { dateKeyFromToday, showDay, showMoment } from '../../../utils/dates';
import { doctorPhoto } from '../../../utils/doctorPhoto';
import { downloadRecord } from '../../../utils/downloadRecord';
import { EditRecordModal } from './EditRecordModal';
import { HistoryModal } from './HistoryModal';
import { UploadModal } from './UploadModal';

function EditProfileModal() {
  const { closeModal } = useApp();
  return (
    <Modal title="Edit personal information" onClose={closeModal}>
      <p className="m-text">Update the profile details used across your MediVault dashboard.</p>
      <ProfileForm autoFocus onDone={closeModal} onCancel={closeModal} />
    </Modal>
  );
}

function RecordModal({ id }: { id: string }) {
  const { records, closeModal, notify, openModal, removeRecord } = useApp();
  const record = records.find((item) => item.id === id);
  const { status: fileStatus, url: previewUrl } = useStoredFile(record);
  if (!record) return null;

  const requestDelete = () =>
    openModal({
      kind: 'confirm',
      title: 'Delete this medical record?',
      message: `"${record.title}" will be deleted and removed from any active shares.`,
      confirmLabel: 'Delete record',
      danger: true,
      onConfirm: () => {
        removeRecord(record.id);
        notify('Record deleted.');
      },
    });

  return (
    <Modal title={record.title} onClose={closeModal}>
      <p className="m-meta">
        {record.provider} • {record.fileType} • {record.category}
      </p>
      <p className="m-meta">
        Record date: {showDay(record.recordDate)} • Uploaded: {showMoment(record.uploadedAt)}
      </p>
      <span
        className={`pill ${record.status === 'Processed' ? 'p-ok' : record.status === 'Failed' ? 'p-er' : 'p-wa'}`}
      >
        {record.status}
      </span>
      {previewUrl && record.fileType === 'PDF' ? (
        <iframe className="record-preview" title={`${record.title} preview`} src={previewUrl} />
      ) : previewUrl && (record.fileType === 'JPG' || record.fileType === 'PNG') ? (
        <img className="record-image-preview" src={previewUrl} alt={`Preview of ${record.title}`} />
      ) : (
        <p className="preview-unavailable">
          {fileStatus === 'loading'
            ? 'Loading preview...'
            : fileStatus === 'missing'
              ? 'The uploaded file is no longer available in this browser. Upload it again to view or download it.'
              : 'No preview is available. You can download the record.'}
        </p>
      )}
      {record.description && (
        <p className="m-text">
          <b>Description:</b> {record.description}
        </p>
      )}
      <p className="m-text">{record.summary}</p>
      {record.findings.length > 0 && (
        <ul className="m-list">
          {record.findings.map((finding) => (
            <li key={finding}>{finding}</li>
          ))}
        </ul>
      )}
      <div className="m-actions">
        <button type="button" className="m-btn danger" onClick={requestDelete}>
          Delete
        </button>
        <button
          type="button"
          className="m-btn"
          onClick={() => openModal({ kind: 'edit-record', id: record.id })}
        >
          Edit
        </button>
        <button
          type="button"
          className="m-btn"
          onClick={() => openModal({ kind: 'share', recordId: record.id })}
        >
          Share
        </button>
        <button
          type="button"
          className="m-btn primary"
          disabled={fileStatus === 'loading' || fileStatus === 'missing'}
          onClick={() => void downloadRecord(record)}
        >
          Download
        </button>
      </div>
    </Modal>
  );
}

function ShareModal({ recordId }: { recordId?: string }) {
  const { records, myDoctors, addShare, closeModal, notify } = useApp();
  const navigate = useNavigate();
  const [doctorId, setDoctorId] = useState(myDoctors[0]?.id ?? '');
  const [selectedIds, setSelectedIds] = useState<string[]>(recordId ? [recordId] : []);
  const [permission, setPermission] = useState<'View Only' | 'View and Download'>('View Only');
  const [expiresAt, setExpiresAt] = useState(() => dateKeyFromToday(30));
  const [error, setError] = useState('');
  const submit = () => {
    const result = addShare(doctorId, selectedIds, permission, expiresAt);
    if (result.error) {
      setError(result.error);
      return;
    }
    notify(
      result.updated
        ? 'These records were already shared with this doctor. The sharing settings were updated.'
        : 'Record access shared.',
    );
    closeModal();
  };

  if (!myDoctors.length) {
    return (
      <Modal title="Share medical records" onClose={closeModal}>
        <p className="m-text">
          You can share records with a doctor after they have accepted an appointment with you.
        </p>
        <div className="m-actions">
          <button type="button" className="m-btn" onClick={closeModal}>
            Close
          </button>
          <button
            type="button"
            className="m-btn primary"
            onClick={() => {
              closeModal();
              navigate(`${PATIENT_ROUTES.appointments}?booking=1`);
            }}
          >
            Request an appointment
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Share medical records" onClose={closeModal}>
      <div className="m-field">
        <span>Choose doctor</span>
        <Dropdown
          className="dropdown-modal"
          ariaLabel="Choose doctor"
          value={doctorId}
          options={myDoctors.map((doctor) => ({
            label: `${doctor.name} · ${doctor.specialty}`,
            value: doctor.id,
          }))}
          onChange={setDoctorId}
        />
      </div>
      <fieldset className="share-record-options">
        <legend>Select records</legend>
        {records.length ? (
          records.map((record) => (
            <label key={record.id}>
              <input
                type="checkbox"
                checked={selectedIds.includes(record.id)}
                onChange={(event) => {
                  const { checked } = event.target;
                  setError('');
                  setSelectedIds((current) =>
                    checked ? [...current, record.id] : current.filter((id) => id !== record.id),
                  );
                }}
              />
              {record.title} ({showDay(record.recordDate)})
            </label>
          ))
        ) : (
          <p>No records available to share.</p>
        )}
      </fieldset>
      <div className="m-field">
        <span>Permission</span>
        <Dropdown
          className="dropdown-modal"
          ariaLabel="Sharing permission"
          value={permission}
          options={[
            { label: 'View Only', value: 'View Only' },
            { label: 'View and Download', value: 'View and Download' },
          ]}
          onChange={(value) => {
            if (value === 'View Only' || value === 'View and Download') setPermission(value);
          }}
        />
      </div>
      <label className="m-field">
        Expiration date
        <input
          type="date"
          min={dateKeyFromToday(1)}
          value={expiresAt}
          onChange={(event) => {
            setExpiresAt(event.target.value);
            setError('');
          }}
        />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <p className="m-text">
        Only doctors who accepted an appointment with you are listed. The doctor sees only the
        records you select, and you can revoke access at any time.
      </p>
      <div className="m-actions">
        <button type="button" className="m-btn" onClick={closeModal}>
          Cancel
        </button>
        <button type="button" className="m-btn primary" disabled={!records.length} onClick={submit}>
          Confirm sharing
        </button>
      </div>
    </Modal>
  );
}

function DoctorModal({ id }: { id: string }) {
  const { doctors, closeModal } = useApp();
  const navigate = useNavigate();
  const doctor = doctors.find((item) => item.id === id);
  if (!doctor) return null;

  return (
    <Modal title={`${doctor.name} profile`} onClose={closeModal}>
      <div className="doctor-modal-profile">
        <img src={doctorPhoto(doctor)} alt="" />
        <div>
          <h3>{doctor.name}</h3>
          <p>
            {doctor.specialty} · {doctor.hospital}
          </p>
          <p>
            {doctor.qualifications} · {doctor.experience} years of experience
          </p>
          <p>
            Consultation fee:{' '}
            {doctor.fee === null ? 'not provided' : `Rs. ${doctor.fee.toLocaleString()}`}
          </p>
          <p>
            License: {doctor.licenseNumber} · Next free day: {doctor.availability}
          </p>
          <VerificationBadge status={doctor.verification} />
        </div>
      </div>
      {doctor.about && <p className="m-text">{doctor.about}</p>}
      {doctor.verification !== 'Verified' && (
        <p className="m-text">Appointments open once an administrator has verified this doctor.</p>
      )}
      <div className="m-actions">
        <button type="button" className="m-btn" onClick={closeModal}>
          Close
        </button>
        <button
          type="button"
          className="m-btn primary"
          disabled={doctor.verification !== 'Verified'}
          onClick={() => {
            closeModal();
            navigate(
              `${PATIENT_ROUTES.appointments}?doctor=${encodeURIComponent(doctor.id)}&booking=1`,
            );
          }}
        >
          Book appointment
        </button>
      </div>
    </Modal>
  );
}

export function ModalHost() {
  const { modal, closeModal } = useApp();
  if (!modal) return null;
  switch (modal.kind) {
    case 'upload':
      return <UploadModal initialFiles={modal.files} />;
    case 'edit-profile':
      return <EditProfileModal />;
    case 'record':
      return <RecordModal id={modal.id} />;
    case 'edit-record':
      return <EditRecordModal id={modal.id} />;
    case 'share':
      return <ShareModal recordId={modal.recordId} />;
    case 'doctor':
      return <DoctorModal id={modal.id} />;
    case 'history':
      return <HistoryModal kind={modal.entry} id={modal.id} />;
    case 'confirm':
      return (
        <Modal title={modal.title} onClose={closeModal}>
          <p className="m-text">{modal.message}</p>
          <div className="m-actions">
            <button type="button" className="m-btn" onClick={closeModal}>
              {modal.cancelLabel ?? 'Cancel'}
            </button>
            <button
              type="button"
              className={modal.danger ? 'm-btn danger' : 'm-btn primary'}
              onClick={() => {
                closeModal();
                modal.onConfirm();
              }}
            >
              {modal.confirmLabel}
            </button>
          </div>
        </Modal>
      );
  }
}
