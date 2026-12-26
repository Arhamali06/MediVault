import { useNavigate } from 'react-router-dom';
import { useDoctor } from '../../../context/DoctorStore';
import { useStoredFile } from '../../../hooks/useStoredFile';
import { DOCTOR_ROUTES } from '../../../routes/paths';
import { showMoment } from '../../../utils/dates';
import { formatDay } from '../../../utils/schedule';
import { Modal } from '../../patient/ui/Modal';

/** A record a patient shared. Closes its contents as soon as the permission ends. */
export function RecordModal({ id }: { id: string }) {
  const { records, patientById, loadFile, downloadRecord, closeModal } = useDoctor();
  const navigate = useNavigate();
  const record = records.find((item) => item.id === id);
  const patient = record && patientById(record.patientId);
  const { status: fileStatus, url } = useStoredFile(record, loadFile);

  if (!record || !patient) {
    return (
      <Modal title="Record not available" onClose={closeModal}>
        <p className="m-text">
          This record is not shared with you. Only the patient can give access to it.
        </p>
        <div className="m-actions">
          <button type="button" className="m-btn" onClick={closeModal}>
            Close
          </button>
        </div>
      </Modal>
    );
  }
  const mayDownload = record.permission === 'View and Download';

  return (
    <Modal title={record.title} onClose={closeModal}>
      <p className="m-meta">
        {patient.name} ({patient.pid}) • {record.category} • {record.fileType}
      </p>
      <p className="m-meta">
        Record date: {formatDay(record.recordDate)} • Uploaded: {showMoment(record.uploadedAt)}
      </p>
      {url && record.fileType === 'PDF' && (
        <iframe
          className="record-preview"
          title={`${record.title} preview`}
          src={mayDownload ? url : `${url}#toolbar=0`}
        />
      )}
      {url && record.fileType !== 'PDF' && (
        <img className="record-image-preview" src={url} alt={`Preview of ${record.title}`} />
      )}
      {record.uploaded && !url && (
        <p className="preview-unavailable">
          {fileStatus === 'loading'
            ? 'Loading preview...'
            : 'The uploaded file is not available in this browser.'}
        </p>
      )}
      {record.description && (
        <p className="m-text">
          <b>Description:</b> {record.description}
        </p>
      )}
      <p className="m-text">{record.summary}</p>
      {record.findings.length > 0 && (
        <div className="d-findings">
          <b>Findings</b>
          <ul className="m-list">
            {record.findings.map((finding) => (
              <li key={finding}>{finding}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="m-meta">Permission from the patient: {record.permission}</p>
      <div className="m-actions d-wrap">
        <button
          type="button"
          className="m-btn"
          onClick={() => {
            closeModal();
            navigate(`${DOCTOR_ROUTES.assistant}?reports=${encodeURIComponent(record.id)}`);
          }}
        >
          Summarize with AI
        </button>
        <button
          type="button"
          className="m-btn primary"
          disabled={!mayDownload}
          title={mayDownload ? undefined : 'The patient allows viewing only'}
          onClick={() => void downloadRecord(record)}
        >
          Download
        </button>
      </div>
    </Modal>
  );
}
