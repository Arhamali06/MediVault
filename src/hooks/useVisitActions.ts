import { useDoctor } from '../context/DoctorStore';
import type { MenuItem } from '../components/doctor/ui/ActionMenu';
import type { Visit } from '../types/doctor';
import { formatDay, statusOf } from '../utils/schedule';

/** Everything the doctor can do with an appointment, shared by lists, menus and the details dialog. */
export function useVisitActions() {
  const { patientById, approveVisit, setVisitStatus, openModal, notify } = useDoctor();
  const nameOf = (visit: Visit) => patientById(visit.patientId)?.name ?? 'this patient';

  const approve = (visit: Visit) => {
    notify(approveVisit(visit.id) ?? `Appointment with ${nameOf(visit)} approved.`);
  };
  const reject = (visit: Visit) =>
    openModal({
      kind: 'confirm',
      title: 'Reject this request?',
      message: `${nameOf(visit)} asked for ${formatDay(visit.date)} at ${visit.time}. The request will be moved to the rejected appointments.`,
      confirmLabel: 'Reject request',
      cancelLabel: 'Keep request',
      danger: true,
      onConfirm: () => {
        setVisitStatus(visit.id, 'Rejected');
        notify('Appointment request rejected.');
      },
    });
  const cancel = (visit: Visit) =>
    openModal({
      kind: 'confirm',
      title: 'Cancel this appointment?',
      message: `The appointment with ${nameOf(visit)} on ${formatDay(visit.date)} at ${visit.time} will be cancelled and the time becomes free again.`,
      confirmLabel: 'Cancel appointment',
      cancelLabel: 'Keep appointment',
      danger: true,
      onConfirm: () => {
        setVisitStatus(visit.id, 'Cancelled');
        notify('Appointment cancelled.');
      },
    });

  const menuFor = (visit: Visit): MenuItem[] => {
    const status = statusOf(visit);
    const items: MenuItem[] = [
      {
        label: 'View details',
        icon: 'eye',
        onSelect: () => openModal({ kind: 'visit', id: visit.id }),
      },
    ];
    if (status === 'Confirmed' || status === 'Pending') {
      items.push({
        label: 'Reschedule',
        icon: 'cal',
        onSelect: () => openModal({ kind: 'reschedule', id: visit.id }),
      });
    }
    if (status === 'Confirmed') {
      items.push(
        {
          label: 'Mark as completed',
          icon: 'okc',
          onSelect: () => {
            setVisitStatus(visit.id, 'Completed');
            notify('Appointment marked as completed.');
          },
        },
        { label: 'Cancel', icon: 'x', danger: true, onSelect: () => cancel(visit) },
      );
    }
    if (status === 'Completed') {
      items.push({
        label: 'Mark as no-show',
        icon: 'ban',
        onSelect: () => {
          setVisitStatus(visit.id, 'No-show');
          notify('Appointment marked as no-show.');
        },
      });
    }
    return items;
  };

  return { approve, reject, cancel, menuFor };
}
