import { Icon } from '../../../components/patient/icons/Icon';
import { useApp } from '../../../context/AppStore';
import { requestStatusOf } from '../../../utils/careStatus';
import { showDay, showMoment } from '../../../utils/dates';
import { doctorPhoto } from '../../../utils/doctorPhoto';

/** Doctors who ask for records. Nothing is shared until the patient chooses the records. */
export function RequestList() {
  const { requests, appointments, doctors, openModal } = useApp();
  const rows = requests
    .map((request) => ({ request, status: requestStatusOf(request, appointments) }))
    .sort((a, b) => Number(b.status === 'Pending') - Number(a.status === 'Pending'));

  return (
    <div className="card shared-list">
      {rows.map(({ request, status }) => {
        const visit = appointments.find((item) => item.id === request.appointmentId);
        return (
          <article className="shr record-request" key={request.id}>
            <div className="pa">
              <img src={doctorPhoto(doctors.find((item) => item.id === request.doctorId))} alt="" />
            </div>
            <div>
              <div className="nm">{request.doctorName}</div>
              <div className="sb">
                {request.specialty} • {request.hospital}
              </div>
              <p>
                <b>Asks for:</b> {request.categories.join(', ')}
                {request.detail && ` (${request.detail})`}
              </p>
              <p>
                <b>Reason:</b> {request.reason}
              </p>
              {request.reply && (
                <p>
                  <b>Your message:</b> {request.reply}
                </p>
              )}
              <small>
                Received {showMoment(request.createdAt)}
                {visit && ` • For your appointment on ${showDay(visit.date)} at ${visit.time}`}
              </small>
            </div>
            <div className="request-side">
              <span
                className={`sp4 ${status === 'Pending' ? 'wa' : status === 'Shared' ? 'ok' : 'ex'}`}
              >
                {status}
              </span>
              {status === 'Pending' && (
                <>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => openModal({ kind: 'share', requestId: request.id })}
                  >
                    <Icon name="share" /> Choose Records
                  </button>
                  <button
                    type="button"
                    className="vac danger-text"
                    onClick={() => openModal({ kind: 'decline-request', id: request.id })}
                  >
                    <Icon name="x" /> Decline
                  </button>
                </>
              )}
            </div>
          </article>
        );
      })}
      {!rows.length && <p className="empty">No doctor has asked you for records.</p>}
    </div>
  );
}
