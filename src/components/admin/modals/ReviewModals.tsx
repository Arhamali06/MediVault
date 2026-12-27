import { useEffect, useState, type FormEvent } from 'react';
import { CHECKS, DOCUMENTS, missingDocuments } from '../../../config/doctorDocuments';
import { useAdmin } from '../../../context/AdminStore';
import {
  MAX_REJECTION_REASON,
  approvalProblem,
  approveDoctor,
  isLicenseExpired,
  loadApplicationFile,
  rejectDoctor,
  reopenApplication,
  requestChanges,
  setCheck,
  startReview,
} from '../../../services/clinic/admin';
import { useStoredFile } from '../../../hooks/useStoredFile';
import { applicationStatusOf } from '../../../services/clinic/adminView';
import type { AdminDoctor } from '../../../types/admin';
import type { DocumentKind } from '../../../types/clinic';
import { showDay, showMoment } from '../../../utils/dates';
import { Icon } from '../../patient/icons/Icon';
import { Modal } from '../../patient/ui/Modal';
import { AccountTag, ApplicationTag, Facts, UserAvatar } from '../ui/Bits';

const useApplicant = (id: string): AdminDoctor | undefined =>
  useAdmin().doctors.find((doctor) => doctor.id === id);

/** The application of a doctor with everything needed to decide about it. */
export function ReviewModal({ id }: { id: string }) {
  const { openModal, closeModal, notify } = useAdmin();
  const doctor = useApplicant(id);
  useEffect(() => startReview(id), [id]);
  if (!doctor) return null;
  const { application, verification } = doctor;
  const { details } = application;
  const missing = missingDocuments(doctor.specialty, application);
  const problem = approvalProblem(doctor, application);

  const approve = () =>
    openModal({
      kind: 'confirm',
      title: `Approve ${doctor.name}?`,
      message: 'The doctor becomes verified, and patients can find and book them.',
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
          ['CNIC number', details.cnic],
          ['Date of birth', details.dateOfBirth && showDay(details.dateOfBirth)],
          ['Gender', details.gender],
          ['Phone', doctor.phone],
          ['Address', doctor.address],
          ['PMDC number', doctor.licenseNumber],
          [
            'License expiry',
            details.licenseExpiry &&
              `${showDay(details.licenseExpiry)}${isLicenseExpired(application) ? ' (expired)' : ''}`,
          ],
          ['Specialization', doctor.specialty],
          ['Qualifications', doctor.qualifications],
          ['Medical college', details.college && `${details.college}, ${details.graduationYear}`],
          ['Experience', `${doctor.experience} years`],
          ['Hospital', doctor.hospital],
          ...(doctor.about ? ([['About', doctor.about]] as [string, string][]) : []),
          ['Submitted', showMoment(application.submittedAt)],
          ...(application.updatedAt
            ? ([['New documents', showMoment(application.updatedAt)]] as [string, string][])
            : []),
          ...(application.reviewedAt
            ? ([['Reviewed', showMoment(application.reviewedAt)]] as [string, string][])
            : []),
          ...(verification === 'Rejected'
            ? ([['Rejection reason', application.reason]] as [string, string][])
            : []),
        ]}
      />
      {verification === 'Pending' && application.stage === 'Changes Requested' && (
        <p className="d-note a-gap">
          Waiting for the doctor to send: {application.requested.join(', ')}. Your message: “
          {application.reason}”
        </p>
      )}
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
      {verification === 'Pending' && (
        <>
          <fieldset className="a-checks">
            <legend>Checklist</legend>
            {CHECKS.map((check) => (
              <label key={check.id}>
                <input
                  type="checkbox"
                  checked={application.checks.includes(check.id)}
                  onChange={(event) => setCheck(id, check.id, event.target.checked)}
                />
                {check.text}
              </label>
            ))}
          </fieldset>
          <p className="a-hint" id="approve-hint">
            {problem ?? 'Everything is confirmed. You can approve this doctor.'}{' '}
            <a href="https://pmdc.pk" target="_blank" rel="noreferrer">
              Open the PMDC website
            </a>
          </p>
        </>
      )}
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
            <button
              type="button"
              className="m-btn"
              onClick={() => openModal({ kind: 'changes', id })}
            >
              Ask for changes
            </button>
            <button
              type="button"
              className="m-btn primary"
              disabled={problem !== null}
              aria-describedby="approve-hint"
              onClick={approve}
            >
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

/** Sends the application back: the doctor signs in and hands in the chosen documents again. */
export function ChangesModal({ id }: { id: string }) {
  const { openModal, closeModal, notify } = useAdmin();
  const doctor = useApplicant(id);
  const [kinds, setKinds] = useState<DocumentKind[]>(() =>
    doctor
      ? [
          ...new Set([
            ...doctor.application.requested,
            ...missingDocuments(doctor.specialty, doctor.application),
          ]),
        ]
      : [],
  );
  const [message, setMessage] = useState(
    doctor?.application.stage === 'Changes Requested' ? doctor.application.reason : '',
  );
  const [error, setError] = useState('');
  if (!doctor) return null;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = requestChanges(id, kinds, message);
    if (problem) {
      setError(problem);
      return;
    }
    closeModal();
    notify(`${doctor.name} will see your request when signing in.`);
  };
  return (
    <Modal title="Ask for changes" onClose={closeModal}>
      <form onSubmit={submit} noValidate>
        <p className="m-text">
          {doctor.name} sees your message when signing in and can send these documents again. With
          the CNIC front or the license, the numbers can be corrected too.
        </p>
        <fieldset className="a-checks">
          <legend>What should be sent again?</legend>
          {DOCUMENTS.map(({ kind }) => (
            <label key={kind}>
              <input
                type="checkbox"
                checked={kinds.includes(kind)}
                onChange={(event) => {
                  const others = kinds.filter((item) => item !== kind);
                  setKinds(event.target.checked ? [...others, kind] : others);
                  setError('');
                }}
              />
              {kind}
            </label>
          ))}
        </fieldset>
        <label className="m-field">
          Message to the doctor
          <textarea
            rows={3}
            maxLength={MAX_REJECTION_REASON}
            aria-invalid={Boolean(error)}
            placeholder="For example: the photo of your license is blurry."
            value={message}
            onChange={(event) => {
              setMessage(event.target.value);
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
          <button type="submit" className="m-btn primary">
            Send request
          </button>
        </div>
      </form>
    </Modal>
  );
}

/** What the doctor typed in, to compare with the document. */
function typedDetails(doctor: AdminDoctor, kind: DocumentKind): [string, string][] {
  const { details } = doctor.application;
  switch (kind) {
    case 'CNIC front':
    case 'CNIC back':
      return [
        ['CNIC number', details.cnic],
        ['Date of birth', details.dateOfBirth && showDay(details.dateOfBirth)],
      ];
    case 'Medical license':
      return [
        ['PMDC number', doctor.licenseNumber],
        ['Valid until', details.licenseExpiry && showDay(details.licenseExpiry)],
      ];
    case 'Degree certificate':
      return [
        ['Medical college', details.college],
        ['Graduated', details.graduationYear],
      ];
    case 'Specialization certificate':
      return [
        ['Specialization', doctor.specialty],
        ['Qualifications', doctor.qualifications],
      ];
    case 'Experience letter':
      return [
        ['Hospital', doctor.hospital],
        ['Experience', `${doctor.experience} years`],
      ];
  }
}

/** The document next to the typed details. Sample applications have no file, so a card stands in. */
export function DocumentModal({ id, index }: { id: string; index: number }) {
  const { openModal, closeModal } = useAdmin();
  const doctor = useApplicant(id);
  const item = doctor?.application.documents[index];
  const { status, url } = useStoredFile(
    item && { id: item.fileId, uploaded: item.fileId !== '' },
    loadApplicationFile,
  );
  if (!doctor || !item) return null;
  const facts: [string, string][] = [['Name', doctor.name], ...typedDetails(doctor, item.kind)];
  const isPdf = /\.pdf$/i.test(item.fileName);
  return (
    <Modal title={item.kind} onClose={closeModal}>
      <p className="m-text">Compare the document with what the doctor typed in:</p>
      <Facts facts={facts} />
      <div className="a-gap">
        {!item.fileId ? (
          <div className="a-paper">
            <Icon name={item.kind.startsWith('CNIC') ? 'person' : 'seal'} />
            <h3>{item.kind}</h3>
            <b>{doctor.name}</b>
            <small>{item.fileName}</small>
            <s aria-hidden="true">SAMPLE</s>
          </div>
        ) : url && isPdf ? (
          <iframe className="record-preview" title={item.kind} src={url} />
        ) : url ? (
          <img className="record-image-preview" src={url} alt={item.kind} />
        ) : (
          <p className="preview-unavailable">
            {status === 'loading'
              ? 'Loading the document...'
              : 'This file is not stored in this browser. Ask the doctor to send it again.'}
          </p>
        )}
      </div>
      <div className="m-actions d-wrap">
        {url && (
          <a className="m-btn" href={url} target="_blank" rel="noreferrer">
            Open full size
          </a>
        )}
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
