import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon } from '../../../components/patient/icons/Icon';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import { images } from '../../../assets';
import { useApp } from '../../../context/AppStore';
import type { Appointment } from '../../../types/patient';
import {
  bySoonest,
  earliestBookingDate,
  isPastAppointment,
  isPastSlot,
  isUpcoming,
} from '../../../utils/careStatus';
import { dateKeyFromToday } from '../../../utils/dates';

type AppointmentTab = 'Upcoming' | 'Past' | 'Cancelled';
const TIMES = ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '02:00 PM', '04:00 PM'];
const TAB_FILTERS: Record<AppointmentTab, (item: Appointment) => boolean> = {
  Upcoming: isUpcoming,
  Past: isPastAppointment,
  Cancelled: (item) => item.status === 'Cancelled',
};
/** The later of two date keys. */
const laterDate = (a: string, b: string): string => (a > b ? a : b);

export default function AppointmentsPage() {
  const [params, setParams] = useSearchParams();
  const { appointments, doctors, bookAppointment, cancelAppointment, openModal, notify } = useApp();
  const [tab, setTab] = useState<AppointmentTab>('Upcoming');
  const [doctorId, setDoctorId] = useState(() => {
    const requested = params.get('doctor');
    return (
      doctors.find((doctor) => doctor.id === requested || doctor.name === requested)?.id ??
      doctors[0]?.id ??
      ''
    );
  });
  const doctor = doctors.find((item) => item.id === doctorId);
  const earliestDate = earliestBookingDate(doctor?.availability ?? '');
  const [date, setDate] = useState(() => laterDate(dateKeyFromToday(1), earliestDate));
  const [time, setTime] = useState('');
  const [error, setError] = useState('');
  const [detailsId, setDetailsId] = useState<string | null>(() => params.get('appointment'));
  const visible = appointments
    .filter(TAB_FILTERS[tab])
    .sort((a, b) => (tab === 'Past' ? bySoonest(b, a) : bySoonest(a, b)));
  const countOf = (name: AppointmentTab) => appointments.filter(TAB_FILTERS[name]).length;
  const slotPassed = (slot: string) => Boolean(date) && isPastSlot(date, slot);
  const changeDoctor = (id: string) => {
    const next = doctors.find((item) => item.id === id);
    setDoctorId(id);
    setDate((current) => laterDate(current, earliestBookingDate(next?.availability ?? '')));
    setError('');
  };
  const submitBooking = () => {
    const result = bookAppointment(doctorId, date, time);
    if (result) {
      setError(result);
      return;
    }
    setError('');
    setTime('');
    if (params.has('booking')) {
      const next = new URLSearchParams(params);
      next.delete('booking');
      setParams(next, { replace: true, preventScrollReset: true });
    }
    notify(`Appointment booked with ${doctor?.name}.`);
  };

  return (
    <>
      <div className="tbar">
        {(['Upcoming', 'Past', 'Cancelled'] as AppointmentTab[]).map((name) => (
          <button key={name} className={tab === name ? 'tp on' : 'tp'} onClick={() => setTab(name)}>
            <Icon name={name === 'Upcoming' ? 'cal' : name === 'Past' ? 'clock' : 'x'} />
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
            <h3 style={{ fontSize: '21px' }}>Your {tab} Appointments</h3>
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
                  <img
                    src={appointmentDoctor ? images[appointmentDoctor.avatar] : images.doctor1}
                    alt=""
                  />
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
                  <span className={appointment.status === 'Cancelled' ? 'pl er' : 'pl ok'}>
                    <Icon name={appointment.status === 'Cancelled' ? 'x' : 'okc'} />
                    {appointment.status}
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
                    {isUpcoming(appointment) && (
                      <button
                        className="pb action-button"
                        onClick={() =>
                          openModal({
                            kind: 'confirm',
                            title: 'Cancel appointment?',
                            message: `Cancel your appointment with ${appointment.doctorName} on ${appointment.date}?`,
                            confirmLabel: 'Cancel appointment',
                            cancelLabel: 'Keep appointment',
                            danger: true,
                            onConfirm: () => cancelAppointment(appointment.id),
                          })
                        }
                      >
                        <Icon name="x" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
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
                    <span>Status: {appointment.status}</span>
                  </div>
                )}
              </article>
            );
          })}
          {!visible.length && <p className="empty">No {tab.toLowerCase()} appointments.</p>}
          <div className="nt">
            <Icon name="info" />
            Appointment times are not yet confirmed with the clinic.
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
                options={doctors.map((item) => ({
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
                min={earliestDate}
                value={date}
                onChange={(event) => {
                  setDate(event.target.value);
                  setError('');
                }}
              />
            </span>
          </label>
          <div className="fl" style={{ margin: 0 }}>
            Select Time Slot
          </div>
          <div className="sl">
            {TIMES.map((slot) => (
              <button
                type="button"
                key={slot}
                className={time === slot && !slotPassed(slot) ? 'on' : ''}
                disabled={slotPassed(slot)}
                title={slotPassed(slot) ? 'This time has already passed' : undefined}
                onClick={() => {
                  setTime(slot);
                  setError('');
                }}
              >
                {slot}
              </button>
            ))}
          </div>
          {TIMES.every(slotPassed) && (
            <p className="booking-hint">No times are left on this date. Choose a later date.</p>
          )}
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
            disabled={!doctorId || !date || !time || slotPassed(time)}
            onClick={submitBooking}
          >
            <Icon name="cal" /> Confirm Appointment <Icon name="arr" />
          </button>
          <div className="sp3">
            <Icon name="shk" />
            <div>
              <b>Saved on this device</b>
              <small>Bookings are saved locally in this browser, not sent to a clinic.</small>
            </div>
          </div>
          {params.get('booking') === '1' && (
            <p className="booking-hint">Choose a date and time to complete your booking.</p>
          )}
        </div>
      </section>
    </>
  );
}
