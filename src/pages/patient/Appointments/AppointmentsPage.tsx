import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon } from '../../../components/patient/icons/Icon';
import type { IconName } from '../../../components/patient/icons/iconNames';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import { useApp, type DayPlan } from '../../../context/AppStore';
import type { Appointment, ClinicDoctor } from '../../../types/clinic';
import type { AppointmentView } from '../../../types/patient';
import {
  bySoonest,
  isOpenRequest,
  isShareActive,
  isUpcoming,
  requestStatusOf,
  statusOf,
} from '../../../utils/careStatus';
import { dateKeyFromToday, showMoment, todayKey } from '../../../utils/dates';
import { doctorPhoto } from '../../../utils/doctorPhoto';

type AppointmentTab = 'Upcoming' | 'Requested' | 'Past' | 'Closed';
const TABS: { name: AppointmentTab; icon: IconName; title: string; empty: string }[] = [
  { name: 'Upcoming', icon: 'cal', title: 'Upcoming Appointments', empty: 'upcoming appointments' },
  { name: 'Requested', icon: 'hg', title: 'Open Requests', empty: 'open requests' },
  { name: 'Past', icon: 'clock', title: 'Past Appointments', empty: 'past appointments' },
  {
    name: 'Closed',
    icon: 'x',
    title: 'Cancelled and Rejected',
    empty: 'cancelled or rejected appointments',
  },
];
const MAX_REASON = 300;
const TAB_FILTERS: Record<AppointmentTab, (item: Appointment) => boolean> = {
  Upcoming: isUpcoming,
  Requested: isOpenRequest,
  Past: (item) => ['Completed', 'No-show'].includes(statusOf(item)),
  Closed: (item) => ['Cancelled', 'Rejected', 'Expired'].includes(statusOf(item)),
};
const toneOf = (item: Appointment): string => {
  const status = statusOf(item);
  if (status === 'Requested') return 'pl';
  return status === 'Confirmed' || status === 'Completed' ? 'pl ok' : 'pl er';
};
const iconOf = (item: Appointment): IconName => {
  const tone = toneOf(item);
  return tone === 'pl' ? 'hg' : tone === 'pl ok' ? 'okc' : 'x';
};
const tabOf = (item: Appointment): AppointmentTab =>
  TABS.find(({ name }) => TAB_FILTERS[name](item))?.name ?? 'Upcoming';

/** The first day from tomorrow (or else today) with a free time, looking two months ahead. */
function firstDay(
  doctor: ClinicDoctor | undefined,
  planOf: (doctorId: string, date: string) => DayPlan,
): string {
  if (!doctor) return '';
  const free = (offset: number) =>
    planOf(doctor.id, dateKeyFromToday(offset)).slots.some((slot) => slot.free);
  for (let offset = 1; offset <= 60; offset += 1) {
    if (free(offset)) return dateKeyFromToday(offset);
  }
  return free(0) ? todayKey() : dateKeyFromToday(1);
}

/** Points to the doctor's record request, or offers to share records before the visit. */
function SharePrompt({ appointment }: { appointment: AppointmentView }) {
  const { requests, shares, appointments, openModal } = useApp();
  const { doctorId, doctorName } = appointment;
  const request = requests.find(
    (item) => item.doctorId === doctorId && requestStatusOf(item, appointments) === 'Pending',
  );
  if (!request && shares.some((item) => item.doctorId === doctorId && isShareActive(item))) {
    return null;
  }
  return (
    <div className="share-prompt">
      <span>
        {request
          ? `${doctorName} asks you to share medical records.`
          : `${doctorName} cannot see any of your records. You can share some before the visit.`}
      </span>
      <button
        type="button"
        className="text-button"
        onClick={() =>
          request
            ? openModal({ kind: 'share', requestId: request.id })
            : openModal({ kind: 'share', doctorId })
        }
      >
        {request ? 'Answer request' : 'Share records'}
      </button>
    </div>
  );
}

export default function AppointmentsPage() {
  const [params, setParams] = useSearchParams();
  const {
    appointments,
    doctors,
    planOf,
    requestAppointment,
    cancelAppointment,
    openModal,
    notify,
  } = useApp();
  const [tab, setTab] = useState<AppointmentTab>(() => {
    const linked = appointments.find((item) => item.id === params.get('appointment'));
    return linked ? tabOf(linked) : 'Upcoming';
  });
  const bookable = doctors.filter((item) => item.verification === 'Verified');
  const [doctorId, setDoctorId] = useState(() => {
    const requested = params.get('doctor');
    return (
      bookable.find((item) => item.id === requested || item.name === requested)?.id ??
      bookable[0]?.id ??
      ''
    );
  });
  const doctor = doctors.find((item) => item.id === doctorId);
  const [date, setDate] = useState(() => firstDay(doctor, planOf));
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [detailsId, setDetailsId] = useState<string | null>(() => params.get('appointment'));
  const visible = appointments
    .filter(TAB_FILTERS[tab])
    .sort((a, b) => (tab === 'Past' ? bySoonest(b, a) : bySoonest(a, b)));
  const countOf = (name: AppointmentTab) => appointments.filter(TAB_FILTERS[name]).length;
  const { title, empty } = TABS.find((item) => item.name === tab)!;
  const plan = planOf(doctorId, date);
  // A slot that was taken in the meantime is no longer a choice.
  const chosen = plan.slots.some((slot) => slot.time === time && slot.free) ? time : '';
  const changeDoctor = (id: string) => {
    setDoctorId(id);
    setTime('');
    setDate((current) =>
      planOf(id, current).slots.some((slot) => slot.free)
        ? current
        : firstDay(
            doctors.find((item) => item.id === id),
            planOf,
          ),
    );
    setError('');
  };
  const submitBooking = () => {
    const result = requestAppointment({ doctorId, date, time: chosen, reason });
    if (result) {
      setError(result);
      return;
    }
    setError('');
    setTime('');
    setReason('');
    setTab('Requested');
    if (params.has('booking')) {
      const next = new URLSearchParams(params);
      next.delete('booking');
      setParams(next, { replace: true, preventScrollReset: true });
    }
    notify(`Request sent to ${doctor?.name}. You will see here when it is accepted.`);
  };

  return (
    <>
      <div className="tbar">
        {TABS.map(({ name, icon }) => (
          <button key={name} className={tab === name ? 'tp on' : 'tp'} onClick={() => setTab(name)}>
            <Icon name={icon} />
            {name} {countOf(name)}
          </button>
        ))}
        <button
          className="btn"
          style={{
            marginLeft: 'auto',
            borderRadius: '26px',
            height: '48px',
            padding: '0 30px',
            fontSize: '16px',
          }}
          onClick={() =>
            document
              .querySelector('.booking-panel')
              ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
          }
        >
          <Icon name="plus" /> Book Appointment
        </button>
      </div>
      <section className="g4">
        <div className="card al">
          <div className="h">
            <div className="ah">
              <Icon name="cal" />
            </div>
            <h3 style={{ fontSize: '21px' }}>{title}</h3>
          </div>
          {visible.map((appointment) => {
            const appointmentDoctor = doctors.find((item) => item.id === appointment.doctorId);
            return (
              <article className="ac" key={appointment.id}>
                <div className="dtile">
                  {new Date(`${appointment.date}T00:00:00`).toLocaleDateString(undefined, {
                    weekday: 'short',
                  })}
                  <b>{new Date(`${appointment.date}T00:00:00`).getDate()}</b>
                  {new Date(`${appointment.date}T00:00:00`).toLocaleDateString(undefined, {
                    month: 'short',
                  })}
                </div>
                <div className="pa">
                  <img src={doctorPhoto(appointmentDoctor)} alt="" />
                </div>
                <div>
                  <div className="nm">{appointment.doctorName}</div>
                  <div className="sp2">{appointment.specialty}</div>
                  <div className="mi">
                    <Icon name="bld" />
                    {appointment.hospital}
                  </div>
                  <div className="mi">
                    <Icon name="clock" />
                    {appointment.time}
                  </div>
                </div>
                <div className="rt">
                  <span className={toneOf(appointment)}>
                    <Icon name={iconOf(appointment)} />
                    {statusOf(appointment)}
                  </span>
                  <div className="bs">
                    <button
                      className="pb action-button"
                      onClick={() =>
                        setDetailsId(detailsId === appointment.id ? null : appointment.id)
                      }
                    >
                      <Icon name="eye" />
                      {detailsId === appointment.id ? 'Hide Details' : 'View Details'}
                    </button>
                    {(isUpcoming(appointment) || isOpenRequest(appointment)) && (
                      <button
                        className="pb action-button"
                        onClick={() =>
                          openModal({
                            kind: 'confirm',
                            title: isOpenRequest(appointment)
                              ? 'Cancel this request?'
                              : 'Cancel appointment?',
                            message: `Cancel your appointment with ${appointment.doctorName} on ${appointment.date}?`,
                            confirmLabel: isOpenRequest(appointment)
                              ? 'Cancel request'
                              : 'Cancel appointment',
                            cancelLabel: 'Keep it',
                            danger: true,
                            onConfirm: () =>
                              notify(cancelAppointment(appointment.id) ?? 'Appointment cancelled.'),
                          })
                        }
                      >
                        <Icon name="x" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
                {isUpcoming(appointment) && <SharePrompt appointment={appointment} />}
                {detailsId === appointment.id && (
                  <div className="appointment-details">
                    <b>Appointment details</b>
                    <span>
                      Date: {new Date(`${appointment.date}T00:00:00`).toLocaleDateString()}
                    </span>
                    <span>
                      Consultation fee:{' '}
                      {appointment.fee === null
                        ? 'Not provided'
                        : `Rs. ${appointment.fee.toLocaleString()}`}
                    </span>
                    <span>Reason: {appointment.reason || 'Not provided'}</span>
                    <span>Requested on: {showMoment(appointment.createdAt)}</span>
                    <span>Status: {statusOf(appointment)}</span>
                  </div>
                )}
              </article>
            );
          })}
          {!visible.length && <p className="empty">No {empty}.</p>}
          <div className="nt">
            <Icon name="info" />A request is confirmed once the doctor accepts it.
          </div>
        </div>
        <div className="card bk booking-panel">
          <div className="h">
            <div className="ah">
              <Icon name="steth" />
            </div>
            <h3 style={{ fontSize: '21px' }}>Book an Appointment</h3>
          </div>
          <div className="fl">
            <span>Choose a Doctor</span>
            <span className="sel">
              <Dropdown
                className="dropdown-booking"
                ariaLabel="Choose a doctor for your appointment"
                value={doctorId}
                options={bookable.map((item) => ({
                  label: `${item.name} · ${item.specialty}`,
                  value: item.id,
                }))}
                onChange={changeDoctor}
              />
            </span>
          </div>
          <label className="fl">
            Select Date
            <span className="sel">
              <Icon name="cal" />
              <input
                type="date"
                min={todayKey()}
                max={dateKeyFromToday(365)}
                value={date}
                onChange={(event) => {
                  setDate(event.target.value);
                  setTime('');
                  setError('');
                }}
              />
            </span>
          </label>
          <div className="fl" style={{ margin: 0 }}>
            Select Time Slot
          </div>
          <div className="sl">
            {plan.slots.map((slot) => (
              <button
                type="button"
                key={slot.time}
                className={chosen === slot.time ? 'on' : ''}
                aria-pressed={chosen === slot.time}
                disabled={!slot.free}
                title={slot.free ? undefined : 'This time is not available'}
                onClick={() => {
                  setTime(slot.time);
                  setError('');
                }}
              >
                {slot.time}
              </button>
            ))}
          </div>
          {!plan.slots.some((slot) => slot.free) && (
            <p className="booking-hint">
              {!date
                ? 'Choose a date to see the available times.'
                : plan.closed || 'No times are left on this date. Choose another date.'}
            </p>
          )}
          <label className="m-field booking-reason">
            Reason for Appointment (required)
            <textarea
              rows={3}
              required
              maxLength={MAX_REASON}
              placeholder="Describe your symptoms or what you need"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setError('');
              }}
            />
          </label>
          {doctor && (
            <p className="booking-fee">
              Consultation fee:{' '}
              {doctor.fee === null ? 'Not provided' : `Rs. ${doctor.fee.toLocaleString()}`}
            </p>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="cf"
            type="button"
            disabled={!doctorId || !date || !chosen}
            onClick={submitBooking}
          >
            <Icon name="cal" /> Request Appointment <Icon name="arr" />
          </button>
          <div className="sp3">
            <Icon name="shk" />
            <div>
              <b>Saved on this device</b>
              <small>
                The demo doctor sees your request in this browser. No real clinic is contacted.
              </small>
            </div>
          </div>
          {params.get('booking') === '1' && (
            <p className="booking-hint">Choose a date and time and enter your reason.</p>
          )}
        </div>
      </section>
    </>
  );
}
