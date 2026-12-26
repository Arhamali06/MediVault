import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ActionMenu } from '../../../components/doctor/ui/ActionMenu';
import { PatientAvatar } from '../../../components/doctor/ui/Avatars';
import {
  Banner,
  BannerIcon,
  CardHead,
  EmptyState,
  VisitStatusTag,
} from '../../../components/doctor/ui/Bits';
import { Icon } from '../../../components/patient/icons/Icon';
import { useDoctor } from '../../../context/DoctorStore';
import { useVisitActions } from '../../../hooks/useVisitActions';
import type { Availability, Visit } from '../../../types/doctor';
import { todayKey } from '../../../utils/dates';
import {
  byTime,
  formatDay,
  isOpenRequest,
  isUpcomingVisit,
  statusOf,
} from '../../../utils/schedule';
import { AllAppointments } from './AllAppointments';
import { AvailabilityPanel } from './AvailabilityPanel';

const PREVIEW_ROWS = 3;

export default function AppointmentsPage() {
  const [params, setParams] = useSearchParams();
  const { availability } = useDoctor();
  // Kept here so unsaved schedule changes survive switching between the two tabs.
  const [draft, setDraft] = useState<Availability>(availability);
  const [base, setBase] = useState(availability);
  if (base !== availability) {
    setBase(availability);
    setDraft(availability);
  }
  const onAvailability = params.get('tab') === 'availability';
  const showAll = !onAvailability && params.get('view') === 'all';
  const show = (next: Record<string, string>) => setParams(next, { preventScrollReset: true });

  return (
    <>
      <Banner
        icon={<BannerIcon name="cal" />}
        title={onAvailability ? 'Manage Your Availability' : 'Stay on Schedule'}
        text={
          onAvailability
            ? 'Set your weekly schedule and control when you are available for appointments.'
            : 'Manage your appointments and availability efficiently.'
        }
      />
      <div className="d-tabs" role="tablist" aria-label="Appointments and availability">
        <button
          type="button"
          role="tab"
          aria-selected={!onAvailability}
          className={onAvailability ? undefined : 'on'}
          onClick={() => show({})}
        >
          <Icon name="cal" /> Appointments
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={onAvailability}
          className={onAvailability ? 'on' : undefined}
          onClick={() => show({ tab: 'availability' })}
        >
          <Icon name="clock" /> Availability
        </button>
      </div>
      {onAvailability ? (
        <AvailabilityPanel draft={draft} onChange={setDraft} />
      ) : (
        <section className="d-side-grid">
          {showAll ? (
            <AllAppointments
              pendingOnly={params.get('status') === 'Requested'}
              onBack={() => show({})}
            />
          ) : (
            <Lists onAll={(status) => show({ view: 'all', ...(status && { status }) })} />
          )}
          <Side onAvailability={() => show({ tab: 'availability' })} />
        </section>
      )}
    </>
  );
}

function VisitRow({ visit, children }: { visit: Visit; children: ReactNode }) {
  const { patientById } = useDoctor();
  const patient = patientById(visit.patientId);
  if (!patient) return null;
  return (
    <li className="d-visit">
      <PatientAvatar patient={patient} size={56} />
      <div className="d-visit-who">
        <b>{patient.name}</b>
        <small>Patient ID: {patient.pid}</small>
      </div>
      <div className="d-visit-when">
        <span>
          <Icon name="cal" /> {formatDay(visit.date)} • {visit.time}
        </span>
        <span>
          <Icon name="steth" /> {visit.type}
        </span>
        {visit.reason && <span className="d-reason">Reason: {visit.reason}</span>}
      </div>
      <VisitStatusTag visit={visit} />
      <div className="d-visit-actions">{children}</div>
    </li>
  );
}

function Lists({ onAll }: { onAll: (status?: 'Requested') => void }) {
  const { visits, patientById, openModal } = useDoctor();
  const { approve, reject, menuFor } = useVisitActions();
  const requests = visits.filter(isOpenRequest).sort(byTime);
  const upcoming = visits.filter(isUpcomingVisit).sort(byTime);
  const nameOf = (visit: Visit) => patientById(visit.patientId)?.name;

  return (
    <div className="col">
      <div className="card d-pad">
        <CardHead
          icon="cal"
          title="Appointment Requests"
          text="Review and respond to new appointment requests."
        >
          <button type="button" className="va" onClick={() => onAll('Requested')}>
            View All <Icon name="arr" />
          </button>
        </CardHead>
        {requests.length ? (
          <ul className="d-visits">
            {requests.slice(0, PREVIEW_ROWS).map((visit) => (
              <VisitRow key={visit.id} visit={visit}>
                <button type="button" className="d-yes" onClick={() => approve(visit)}>
                  <Icon name="check" /> Accept
                </button>
                <button type="button" className="d-no" onClick={() => reject(visit)}>
                  <Icon name="close" /> Reject
                </button>
                <ActionMenu label={`More actions for ${nameOf(visit)}`} items={menuFor(visit)} />
              </VisitRow>
            ))}
          </ul>
        ) : (
          <EmptyState text="No open requests. New ones will appear here." />
        )}
      </div>

      <div className="card d-pad">
        <CardHead icon="cald" title="Upcoming Appointments" text="Your confirmed appointments.">
          <button type="button" className="va" onClick={() => onAll()}>
            View All <Icon name="arr" />
          </button>
        </CardHead>
        {upcoming.length ? (
          <ul className="d-visits">
            {upcoming.slice(0, PREVIEW_ROWS).map((visit) => (
              <VisitRow key={visit.id} visit={visit}>
                <button
                  type="button"
                  className="d-plain"
                  onClick={() => openModal({ kind: 'visit', id: visit.id })}
                >
                  View Details
                </button>
                <ActionMenu label={`More actions for ${nameOf(visit)}`} items={menuFor(visit)} />
              </VisitRow>
            ))}
          </ul>
        ) : (
          <EmptyState image="calendarClock" text="No upcoming appointments." />
        )}
      </div>
    </div>
  );
}

function Side({ onAvailability }: { onAvailability: () => void }) {
  const { visits, availability, saveAvailability, openModal, notify } = useDoctor();
  const count = (status: string) => visits.filter((visit) => statusOf(visit) === status).length;
  const completed = count('Completed');
  const upcoming = count('Confirmed');
  const pending = count('Requested');
  const away = availability.unavailableOn === todayKey();

  const toggleToday = () => {
    if (away) {
      saveAvailability({ ...availability, unavailableOn: '' });
      notify('You are available again today.');
      return;
    }
    openModal({
      kind: 'confirm',
      title: 'Mark today as unavailable?',
      message:
        'No new appointments can be booked for today. Appointments that are already confirmed stay in your schedule. This ends automatically tomorrow.',
      confirmLabel: 'Mark as unavailable',
      onConfirm: () => {
        saveAvailability({ ...availability, unavailableOn: todayKey() });
        notify('Today is marked as unavailable.');
      },
    });
  };

  return (
    <div className="col">
      <div className="card d-pad">
        <CardHead icon="bars" title="Appointment Statistics" />
        <div className="d-stat-grid">
          <div>
            <Icon name="cal" />
            <b>{completed + upcoming + pending}</b>
            <small>Total Appointments</small>
          </div>
          <div>
            <Icon name="okc" />
            <b>{completed}</b>
            <small>Completed</small>
          </div>
          <div>
            <Icon name="clock" />
            <b>{upcoming}</b>
            <small>Upcoming</small>
          </div>
          <div>
            <Icon name="hg" />
            <b>{pending}</b>
            <small>Requested</small>
          </div>
        </div>
      </div>
      <div className="card d-pad d-mint">
        <CardHead icon="bolt" title="Quick Actions" />
        <div className="d-links">
          <button type="button" onClick={() => openModal({ kind: 'book' })}>
            <Icon name="plus" />
            <span>
              <b>Book Appointment</b>
              <small>Add a visit for a patient</small>
            </span>
            <Icon name="arr" />
          </button>
          <button type="button" onClick={onAvailability}>
            <Icon name="cal" />
            <span>
              <b>Set Your Availability</b>
              <small>Manage your schedule</small>
            </span>
            <Icon name="arr" />
          </button>
          <button type="button" onClick={toggleToday}>
            <Icon name={away ? 'okc' : 'ban'} />
            <span>
              <b>{away ? 'Mark Today as Available' : 'Mark Today as Unavailable'}</b>
              <small>{away ? 'Bookings are closed today' : 'No bookings for today'}</small>
            </span>
            <Icon name="arr" />
          </button>
          <button type="button" onClick={() => openModal({ kind: 'calendar' })}>
            <Icon name="cal" />
            <span>
              <b>View Schedule Calendar</b>
              <small>Check your full schedule</small>
            </span>
            <Icon name="arr" />
          </button>
        </div>
      </div>
    </div>
  );
}
