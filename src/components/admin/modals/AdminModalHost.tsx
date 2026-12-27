import { useAdmin } from '../../../context/AdminStore';
import { showMoment } from '../../../utils/dates';
import { formatDay } from '../../../utils/schedule';
import { Modal } from '../../patient/ui/Modal';
import { Facts, VisitTag } from '../ui/Bits';
import { ChangesModal, DocumentModal, RejectModal, ReviewModal } from './ReviewModals';
import { AdminProfileModal, EditUserModal, UserActivityModal, UserModal } from './UserModals';

export function AdminModalHost() {
  const { modal, closeModal } = useAdmin();
  if (!modal) return null;
  switch (modal.kind) {
    case 'user':
      return <UserModal id={modal.id} />;
    case 'edit-user':
      return <EditUserModal id={modal.id} />;
    case 'user-activity':
      return <UserActivityModal id={modal.id} />;
    case 'review':
      return <ReviewModal id={modal.id} />;
    case 'reject':
      return <RejectModal id={modal.id} />;
    case 'changes':
      return <ChangesModal id={modal.id} />;
    case 'document':
      return <DocumentModal id={modal.id} index={modal.index} />;
    case 'visit':
      return <VisitModal id={modal.id} />;
    case 'edit-profile':
      return <AdminProfileModal />;
    case 'confirm':
      return (
        <Modal title={modal.title} onClose={closeModal}>
          <p className="m-text">{modal.message}</p>
          <div className="m-actions">
            <button type="button" className="m-btn" onClick={closeModal}>
              Cancel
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

/** Only what is needed to monitor bookings: the reason is between the patient and the doctor. */
function VisitModal({ id }: { id: string }) {
  const { visits, userById, openModal, closeModal } = useAdmin();
  const visit = visits.find((item) => item.id === id);
  if (!visit) return null;
  const patient = userById(visit.patientId);
  const doctor = userById(visit.doctorId);
  return (
    <Modal title={`Appointment ${visit.code}`} onClose={closeModal}>
      <VisitTag status={visit.status} />
      <Facts
        facts={[
          ['Date', formatDay(visit.date)],
          ['Time', `${visit.time} (30 minutes)`],
          ['Patient', visit.patientName],
          ['Contact', patient && `${patient.email}, ${patient.phone}`],
          ['Doctor', visit.doctorName],
          ['Specialization', visit.specialty],
          ['Hospital', doctor?.role === 'Doctor' && doctor.hospital],
          ['Booked on', showMoment(visit.bookedAt)],
          ['Accepted on', visit.acceptedAt ? showMoment(visit.acceptedAt) : 'Not accepted'],
        ]}
      />
      <p className="d-note a-gap">
        The reason and notes of an appointment are only visible to the patient and the doctor.
      </p>
      <div className="m-actions d-wrap">
        <button
          type="button"
          className="m-btn"
          onClick={() => openModal({ kind: 'user', id: visit.patientId })}
        >
          View patient
        </button>
        <button
          type="button"
          className="m-btn"
          onClick={() => openModal({ kind: 'user', id: visit.doctorId })}
        >
          View doctor
        </button>
        <button type="button" className="m-btn primary" onClick={closeModal}>
          Close
        </button>
      </div>
    </Modal>
  );
}
