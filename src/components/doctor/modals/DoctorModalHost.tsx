import { useDoctor } from '../../../context/DoctorStore';
import { HEALTH_TIPS } from '../../../data/doctorAssistant';
import { Icon } from '../../patient/icons/Icon';
import { Modal } from '../../patient/ui/Modal';
import { ActivityList } from '../ui/ActivityList';
import { CalendarModal } from './CalendarModal';
import { PatientFormModal } from './PatientFormModal';
import { PasswordModal, ProfileModal } from './ProfileModals';
import { RecordModal } from './RecordModals';
import { RequestRecordsModal } from './RequestRecordsModal';
import { BookModal, RescheduleModal, VisitModal } from './VisitModals';

export function DoctorModalHost() {
  const { modal, closeModal, activity } = useDoctor();
  if (!modal) return null;
  switch (modal.kind) {
    case 'visit':
      return <VisitModal id={modal.id} />;
    case 'book':
      return <BookModal patientId={modal.patientId} date={modal.date} />;
    case 'reschedule':
      return <RescheduleModal id={modal.id} />;
    case 'calendar':
      return <CalendarModal />;
    case 'patient-form':
      return <PatientFormModal id={modal.id} />;
    case 'record':
      return <RecordModal id={modal.id} />;
    case 'request-records':
      return <RequestRecordsModal patientId={modal.patientId} visitId={modal.visitId} />;
    case 'edit-profile':
      return <ProfileModal />;
    case 'password':
      return <PasswordModal field={modal.field} />;
    case 'activity':
      return (
        <Modal title="Recent activity" onClose={closeModal}>
          <ActivityList items={activity} />
        </Modal>
      );
    case 'tips':
      return (
        <Modal title="Health tips" onClose={closeModal}>
          <ul className="d-tips">
            {HEALTH_TIPS.map((tip) => (
              <li key={tip.title}>
                <Icon name="bulb" />
                <span>
                  <b>{tip.title}</b>
                  {tip.text}
                </span>
              </li>
            ))}
          </ul>
        </Modal>
      );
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
