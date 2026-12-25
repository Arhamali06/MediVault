import { useRef, useState, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../../context/AppStore';
import { CATEGORIES } from '../../../data/mockData';
import { images } from '../../../assets';
import { Dropdown } from '../ui/Dropdown';
import { Icon } from '../icons/Icon';
import { Modal } from '../ui/Modal';
import { ProfileForm } from '../profile/ProfileForm';
import { PATIENT_ROUTES } from '../../../routes/paths';
import { useStoredFile } from '../../../hooks/useStoredFile';
import { dateKeyFromToday } from '../../../utils/dates';
import { downloadRecord } from '../../../utils/downloadRecord';
import { EditRecordModal } from './EditRecordModal';

function EditProfileModal() {
  const { closeModal } = useApp();
  return (
    <Modal title="Edit personal information" onClose={closeModal}>
      <p className="m-text">Update the profile details used across your MediVault dashboard.</p>
      <ProfileForm autoFocus onDone={closeModal} onCancel={closeModal} />
    </Modal>
  );
}

function UploadModal({ initialFiles = [] }: { initialFiles?: File[] }) {
  const { addRecords, closeModal, notify } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>(initialFiles);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const add = (list: FileList | null) => {
    if (!list) return;
    setFiles((current) => [...current, ...Array.from(list)]);
    setErrors([]);
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    add(event.dataTransfer.files);
  };
  const submit = async () => {
    if (busy || !files.length) return;
    setBusy(true);
    const result = await addRecords(files, category);
    setBusy(false);
    setErrors(result.errors);
    if (result.added) {
      notify(`${result.added} file${result.added === 1 ? '' : 's'} added to your records.`);
      if (result.temporary) {
        notify(
          'This browser could not store the file permanently. It will be gone after a refresh.',
        );
      }
      if (!result.errors.length) closeModal();
      else
        setFiles((current) =>
          current.filter((file) =>
            result.errors.some((error) => error.startsWith(`${file.name}:`)),
          ),
        );
    }
  };

  return (
    <Modal title="Upload medical record" onClose={closeModal}>
      <p className="m-text">Files stay in this browser until secure cloud storage is connected.</p>
      <div
        className={dragging ? 'dropzone drag' : 'dropzone'}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <Icon name="up" />
        <p>Drag and drop files here, or</p>
        <button type="button" className="m-btn primary" onClick={() => input.current?.click()}>
          Choose files
        </button>
        <small>PDF, JPG, PNG • Maximum 10 MB per file</small>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(event) => {
            add(event.target.files);
            event.target.value = '';
          }}
        />
      </div>
      {files.length > 0 && (
        <ul className="file-list">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`}>
              <span>{file.name}</span>
              <small>{(file.size / 1024).toFixed(0)} KB</small>
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
              >
                <Icon name="close" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {errors.length > 0 && (
        <ul className="form-errors" role="alert">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
      <div className="m-field">
        <span>Category</span>
        <Dropdown
          className="dropdown-modal"
          ariaLabel="Record category"
          value={category}
          options={CATEGORIES.map((item) => ({ label: item, value: item }))}
          onChange={setCategory}
        />
      </div>
      <div className="m-actions">
        <button type="button" className="m-btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          type="button"
          className="m-btn primary"
          disabled={!files.length || busy}
          onClick={submit}
        >
          {busy ? 'Adding...' : 'Upload'}
        </button>
      </div>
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
        {record.provider} • {record.date} • {record.fileType} • {record.category}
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
  const { records, doctors, addShare, closeModal, notify } = useApp();

  const [doctorId, setDoctorId] = useState(doctors[0]?.id ?? '');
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

  return (
    <Modal title="Share medical records" onClose={closeModal}>
      <div className="m-field">
        <span>Choose doctor</span>
        <Dropdown
          className="dropdown-modal"
          ariaLabel="Choose doctor"
          value={doctorId}
          options={doctors.map((doctor) => ({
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
              {record.title}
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
        Sharing permissions are saved on this device. Doctor-side access starts once a clinic
        connection is set up.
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
        <img src={images[doctor.avatar]} alt="" />
        <div>
          <h3>{doctor.name}</h3>
          <p>
            {doctor.specialty} · {doctor.hospital}
          </p>
          <p>
            {doctor.experience}+ years of experience · Consultation fee:{' '}
            {doctor.fee === null ? 'not provided' : `Rs. ${doctor.fee.toLocaleString()}`}
          </p>
          <p>Availability: {doctor.availability}</p>
        </div>
      </div>
      <p className="m-text">Appointment availability is not yet confirmed with the clinic.</p>
      <div className="m-actions">
        <button type="button" className="m-btn" onClick={closeModal}>
          Close
        </button>
        <button
          type="button"
          className="m-btn primary"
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
