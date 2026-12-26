import { useDoctor } from '../../../context/DoctorStore';
import type { RecordRequest } from '../../../types/clinic';
import { requestStatusOf } from '../../../utils/careStatus';
import { formatAgo, formatDay } from '../../../utils/schedule';
import { Icon } from '../../patient/icons/Icon';

const TONES: Record<ReturnType<typeof requestStatusOf>, string> = {
  Pending: 'wa dot',
  Shared: 'ok',
  Declined: 'er',
  Cancelled: 'off',
  Expired: 'off',
};
const SHOWN = 3;

/** What this doctor asked one patient for, with a button to ask again once it was answered. */
export function RecordRequests({ patientId }: { patientId: string }) {
  const { requests, visits, openModal, cancelRecordRequest, notify } = useDoctor();
  const own = requests.filter((request) => request.patientId === patientId);
  const waiting = own.some((request) => requestStatusOf(request, visits) === 'Pending');

  const withdraw = (request: RecordRequest) =>
    openModal({
      kind: 'confirm',
      title: 'Withdraw this request?',
      message: 'The patient will no longer be asked for these records.',
      confirmLabel: 'Withdraw request',
      cancelLabel: 'Keep request',
      danger: true,
      onConfirm: () => notify(cancelRecordRequest(request.id) ?? 'Request withdrawn.'),
    });

  return (
    <div className="d-block d-requests">
      <div className="d-head">
        <div>
          <h3>Record Requests</h3>
        </div>
        {!waiting && (
          <button
            type="button"
            className="va"
            onClick={() => openModal({ kind: 'request-records', patientId })}
          >
            <Icon name="plus" /> Request Records
          </button>
        )}
      </div>
      {own.slice(0, SHOWN).map((request) => {
        const status = requestStatusOf(request, visits);
        const visit = visits.find((item) => item.id === request.appointmentId);
        return (
          <article className="d-request" key={request.id}>
            <div>
              <b>{request.categories.join(', ')}</b>
              <span className={`d-tag ${TONES[status]}`}>{status}</span>
            </div>
            {request.detail && <p>{request.detail}</p>}
            <p>Reason: {request.reason}</p>
            {request.reply && <p>Patient's message: {request.reply}</p>}
            <small>
              Sent {formatAgo(request.createdAt)}
              {visit && ` • For the appointment on ${formatDay(visit.date)}`}
            </small>
            {status === 'Pending' && (
              <button
                type="button"
                className="text-button danger-text"
                onClick={() => withdraw(request)}
              >
                Withdraw
              </button>
            )}
          </article>
        );
      })}
      {!own.length && <p>You have not asked this patient for records yet.</p>}
    </div>
  );
}
