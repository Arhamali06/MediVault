import { useEffect, useState, type FormEvent } from 'react';
import { useAdmin } from '../../../context/AdminStore';
import {
  MAX_REJECTION_REASON,
  approveDoctor,
  rejectDoctor,
  reopenApplication,
  startReview,
} from '../../../services/clinic/admin';
import { applicationStatusOf } from '../../../services/clinic/adminView';
import type { AdminDoctor } from '../../../types/admin';
import type { DocumentKind } from '../../../types/clinic';
import { showMoment } from '../../../utils/dates';
import { Icon } from '../../patient/icons/Icon';
import { Modal } from '../../patient/ui/Modal';
import { AccountTag, ApplicationTag, Facts, UserAvatar } from '../ui/Bits';

const REQUIRED: DocumentKind[] = ['Medical license', 'Degree certificate', 'Identity card'];

const useApplicant = (id: string): AdminDoctor | undefined =>
  useAdmin().doctors.find((doctor) => doctor.id === id);

/** The application of a doctor with everything needed to decide about it. */
export function ReviewModal({ id }: { id: string }) {
  const { openModal, closeModal, notify } = useAdmin();
  const doctor = useApplicant(id);
  useEffect(() => startReview(id), [id]);
  if (!doctor) return null;
  const { application, verification } = doctor;
  const missing = REQUIRED.filter(
    (kind) => !application.documents.some((item) => item.kind === kind),
  );

  const approve = () =>
    openModal({
      kind: 'confirm',
      title: `Approve ${doctor.name}?`,
      message: `${
        missing.length ? `Not handed in: ${missing.join(', ').toLowerCase()}. ` : ''
      }The doctor becomes verified, and patients can find and book them.`,
      confirmLabel: 'Approve',
      onConfirm: () => notify(approveDoctor(id) ?? `${doctor.name} is now verified.`),
    });

  return (
    <Modal title="Doctor application" onClose={closeModal}>
      <div className="d-person">
        <UserAvatar user={doctor} size={72} />
        <div>
          <b>{doctor.name}</b>
          <small>{doctor.email}</small>
          <p className="d-chips a-tags">
            <ApplicationTag status={applicationStatusOf(doctor)} />
            {doctor.status === 'Suspended' && <AccountTag status={doctor.status} />}
          </p>
        </div>
      </div>
      <Facts
        facts={[
          ['Specialization', doctor.specialty],
          ['Qualifications', doctor.qualifications],
          ['Experience', `${doctor.experience} years`],
          ['License number', doctor.licenseNumber],
          ['Hospital', doctor.hospital],
          ['Phone', doctor.phone],
          ['About', doctor.about],
          ['Submitted', showMoment(application.submittedAt)],
          ...(application.reviewedAt
            ? ([['Reviewed', showMoment(application.reviewedAt)]] as [string, string][])
            : []),
          ...(verification === 'Rejected'
            ? ([['Rejection reason', application.reason]] as [string, string][])
            : []),
        ]}
      />
      <h3 className="a-sub">Submitted documents</h3>
      <ul className="a-docs">
        {application.documents.map((item, index) => (
          <li key={item.kind}>
            <Icon name="file" />
            <span>
              <b>{item.kind}</b>
              <small>{item.fileName}</small>
            </span>
            <button
              type="button"
              className="d-view"
              aria-label={`View ${item.kind.toLowerCase()}`}
              onClick={() => openModal({ kind: 'document', id, index })}
            >
              <Icon name="eye" /> View
            </button>
          </li>
        ))}
        {missing.map((kind) => (
          <li key={kind} className="missing">
            <Icon name="warn" />
            <span>
              <b>{kind}</b>
              <small>Not submitted</small>
            </span>
          </li>
        ))}
      </ul>
      <div className="m-actions d-wrap">
        {verification === 'Pending' && (
          <>
            <button
              type="button"
              className="m-btn danger"
              onClick={() => openModal({ kind: 'reject', id })}
            >
              Reject
            </button>
            <button type="button" className="m-btn primary" onClick={approve}>
              Approve
            </button>
          </>
        )}
        {verification === 'Rejected' && (
          <button
            type="button"
            className="m-btn primary"
            onClick={() =>
              notify(reopenApplication(id) ?? 'The application is under review again.')
            }
          >
            Review again
          </button>
        )}
        {verification === 'Verified' && (
          <>
            <button type="button" className="m-btn" onClick={() => openModal({ kind: 'user', id })}>
              Account details
            </button>
            <button type="button" className="m-btn primary" onClick={closeModal}>
              Close
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}

export function RejectModal({ id }: { id: string }) {
  const { openModal, closeModal, notify } = useAdmin();
  const doctor = useApplicant(id);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  if (!doctor) return null;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = rejectDoctor(id, reason);
    if (problem) {
      setError(problem);
      return;
    }
    closeModal();
    notify(`The application of ${doctor.name} was rejected.`);
  };
  return (
    <Modal title={`Reject ${doctor.name}?`} onClose={closeModal}>
      <form onSubmit={submit} noValidate>
        <p className="m-text">
          The doctor stays hidden from patients and cannot sign in. You can review the application
          again later.
        </p>
        <label className="m-field">
          Reason for the rejection
          <textarea
            rows={4}
            autoFocus
            maxLength={MAX_REJECTION_REASON}
            aria-invalid={Boolean(error)}
            placeholder="For example: the license could not be verified."
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setError('');
            }}
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="m-actions">
          <button type="button" className="m-btn" onClick={() => openModal({ kind: 'review', id })}>
            Back
          </button>
          <button type="submit" className="m-btn danger">
            Reject application
          </button>
        </div>
      </form>
    </Modal>
  );
}

/** The sample applications have no files, so this shows what the document says. */
export function DocumentModal({ id, index }: { id: string; index: number }) {
  const { openModal, closeModal } = useAdmin();
  const doctor = useApplicant(id);
  const item = doctor?.application.documents[index];
  if (!doctor || !item) return null;
  const lines: [string, string][] =
    item.kind === 'Medical license'
      ? [
          ['License number', doctor.licenseNumber],
          ['Specialization', doctor.specialty],
        ]
      : item.kind === 'Degree certificate'
        ? [['Qualifications', doctor.qualifications]]
        : [
            ['Phone', doctor.phone],
            ['Address', doctor.address],
          ];
  return (
    <Modal title={item.kind} onClose={closeModal}>
      <div className="a-paper">
        <Icon name={item.kind === 'Identity card' ? 'person' : 'seal'} />
        <h3>{item.kind}</h3>
        <b>{doctor.name}</b>
        {lines.map(([label, value]) => (
          <p key={label}>
            <small>{label}</small> {value}
          </p>
        ))}
        <s aria-hidden="true">SAMPLE</s>
      </div>
      <p className="d-note a-gap">
        Sample document ({item.fileName}). Real files can be opened here once documents are stored
        on a server.
      </p>
      <div className="m-actions">
        <button
          type="button"
          className="m-btn primary"
          onClick={() => openModal({ kind: 'review', id })}
        >
          Back to the application
        </button>
      </div>
    </Modal>
  );
}
