import { useDoctor } from '../context/DoctorStore';
import type { MenuItem } from '../components/doctor/ui/ActionMenu';
import type { Visit } from '../types/doctor';
import { todayKey } from '../utils/dates';
import { formatDay, statusOf } from '../utils/schedule';

/** Everything the doctor can do with an appointment, shared by lists, menus and the details dialog. */
export function useVisitActions() {
  const { patientById, approveVisit, setVisitStatus, openModal, notify } = useDoctor();
  const nameOf = (visit: Visit) => patientById(visit.patientId)?.name ?? 'this patient';

  const approve = (visit: Visit) => {
    notify(approveVisit(visit.id) ?? `Appointment with ${nameOf(visit)} accepted.`);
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
        notify(setVisitStatus(visit.id, 'Rejected') ?? 'Appointment request rejected.');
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
        notify(setVisitStatus(visit.id, 'Cancelled') ?? 'Appointment cancelled.');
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
    if (status === 'Confirmed' || status === 'Requested') {
      items.push({
        label: 'Reschedule',
        icon: 'cal',
        onSelect: () => openModal({ kind: 'reschedule', id: visit.id }),
      });
    }
    if (status === 'Confirmed' && visit.date <= todayKey()) {
      items.push({
        label: 'Mark as completed',
        icon: 'okc',
        onSelect: () => {
          notify(setVisitStatus(visit.id, 'Completed') ?? 'Appointment marked as completed.');
        },
      });
    }
    if (status === 'Confirmed') {
      items.push({ label: 'Cancel', icon: 'x', danger: true, onSelect: () => cancel(visit) });
    }
    if (status === 'Completed') {
      items.push({
        label: 'Mark as no-show',
        icon: 'ban',
        onSelect: () => {
          notify(setVisitStatus(visit.id, 'No-show') ?? 'Appointment marked as no-show.');
        },
      });
    }
    return items;
  };

  return { approve, reject, cancel, menuFor };
}
