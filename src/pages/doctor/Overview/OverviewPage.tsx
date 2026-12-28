import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActionMenu } from '../../../components/doctor/ui/ActionMenu';
import { ActivityList } from '../../../components/doctor/ui/ActivityList';
import { DoctorPhoto, PatientAvatar } from '../../../components/doctor/ui/Avatars';
import {
  Banner,
  BannerIcon,
  CardHead,
  EmptyState,
  VisitStatusTag,
} from '../../../components/doctor/ui/Bits';
import { Sparkline } from '../../../components/doctor/ui/Sparkline';
import { Icon } from '../../../components/patient/icons/Icon';
import type { IconName } from '../../../components/patient/icons/iconNames';
import { CountUp } from '../../../components/patient/ui/CountUp';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import { NextUp } from '../../../components/patient/ui/NextUp';
import { WeekStrip } from '../../../components/patient/ui/WeekStrip';
import { useDoctor } from '../../../context/DoctorStore';
import { useVisitActions } from '../../../hooks/useVisitActions';
import { DOCTOR_ROUTES } from '../../../routes/paths';
import type { Visit } from '../../../types/doctor';
import { bySoonest } from '../../../utils/careStatus';
import { dateKeyFromToday, fromDateKey, todayKey, untilDay } from '../../../utils/dates';
import {
  ageOf,
  byTime,
  isOpenRequest,
  isUpcomingVisit,
  statusOf,
  visitRange,
} from '../../../utils/schedule';

const PERIODS = [
  { label: 'Last 7 days', value: '7' },
  { label: 'Last 30 days', value: '30' },
  { label: 'Last 12 months', value: '365' },
];
const QUICK_ACTIONS: { icon: IconName; label: string; path: string }[] = [
  { icon: 'cal', label: 'View Appointments', path: DOCTOR_ROUTES.appointments },
  { icon: 'users', label: 'Manage Patients', path: DOCTOR_ROUTES.patients },
  { icon: 'folder', label: 'Access Records', path: DOCTOR_ROUTES.records },
  { icon: 'bot', label: 'Open AI Assistant', path: DOCTOR_ROUTES.assistant },
];

const isBooked = (visit: Visit) => ['Confirmed', 'Completed', 'No-show'].includes(statusOf(visit));
const longDay = (key: string) =>
  fromDateKey(key).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
const dayName = (offset: number) =>
  offset === -1
    ? 'Yesterday'
    : offset === 0
      ? 'Today'
      : offset === 1
        ? 'Tomorrow'
        : fromDateKey(dateKeyFromToday(offset)).toLocaleDateString('en-US', { weekday: 'long' });

export default function OverviewPage() {
  const navigate = useNavigate();
  const { profile, patients, visits, activity, patientById, openModal } = useDoctor();
  const { menuFor } = useVisitActions();
  const [offset, setOffset] = useState('0');
  const [period, setPeriod] = useState('30');

  const week = Array.from({ length: 7 }, (_, index) => index);
  const day = dateKeyFromToday(Number(offset));
  const booked = visits.filter(isBooked);
  const bookedOn = (key: string) => booked.filter((visit) => visit.date === key);
  const schedule = bookedOn(day).sort(byTime);
  const change = bookedOn(todayKey()).length - bookedOn(dateKeyFromToday(-1)).length;
  const upcoming = visits.filter(isUpcomingVisit);
  const ahead = week.map((index) => ({ index, count: bookedOn(dateKeyFromToday(index)).length }));
  const busiest = ahead.reduce((most, item) => (item.count > most.count ? item : most));
  const next = [...upcoming].sort(bySoonest)[0];
  const nextPatient = next && patientById(next.patientId);
  const requests = visits.filter(isOpenRequest);
  const newPatients = (days: number) =>
    patients.filter((patient) => patient.since > dateKeyFromToday(-days)).length;

  const completed = visits.filter((visit) => statusOf(visit) === 'Completed').length;
  const cancelled = visits.filter((visit) => visit.status === 'Cancelled').length;
  const total = completed + upcoming.length + cancelled;
  const share = (count: number) => (total ? Math.round((count / total) * 100) : 0);

  const inPeriod = booked.filter(
    (visit) => visit.date > dateKeyFromToday(-Number(period)) && visit.date <= todayKey(),
  );
  const attended = inPeriod.filter((visit) => statusOf(visit) === 'Completed').length;
  const missed = inPeriod.filter((visit) => visit.status === 'No-show').length;

  return (
    <>
      <Banner
        heading
        icon={<BannerIcon name="person" />}
        title={`Welcome\u00a0back, ${profile.displayName || profile.name}!`}
        text="Care starts with connection."
      >
        <div className="d-day">
          <Icon name="cal" />
          <div>
            <Dropdown
              ariaLabel="Day shown in the schedule"
              value={offset}
              options={[-1, 0, 1, 2, 3, 4, 5, 6].map((value) => ({
                label: dayName(value),
                value: String(value),
              }))}
              onChange={setOffset}
            />
            <small>{longDay(day)}</small>
          </div>
        </div>
      </Banner>

      <section className="stats">
        <div className="card stat">
          <div className="ic g">
            <Icon name="cal" />
          </div>
          <div>
            <b className="d-num">
              <CountUp value={bookedOn(todayKey()).length} />
            </b>
            <small>Today's Appointments</small>
            <span className="d-trend">
              {change === 0
                ? 'Same as yesterday'
                : `${change > 0 ? '↑ +' : '↓ '}${change} vs yesterday`}
            </span>
          </div>
          <Sparkline
            color="var(--chart-green, #1f9e86)"
            values={week.map((index) => bookedOn(dateKeyFromToday(index - 6)).length)}
          />
        </div>
        <div className="card stat">
          <div className="ic b">
            <Icon name="users" />
          </div>
          <div>
            <b className="d-num">
              <CountUp value={patients.length} />
            </b>
            <small>Total Patients</small>
            <span className="d-trend">↑ +{newPatients(30)} in 30 days</span>
          </div>
          <Sparkline
            color="var(--chart-blue, #2f7de1)"
            values={week.map((index) => patients.length - newPatients((6 - index) * 5))}
          />
        </div>
        <div className="card stat">
          <div className="ic v">
            <Icon name="clock" />
          </div>
          <div>
            <b className="d-num">
              <CountUp value={upcoming.length} />
            </b>
            <small>Upcoming Appointments</small>
            <span className="d-trend">
              {upcoming.filter((visit) => visit.date === todayKey()).length} still today
            </span>
          </div>
          <Sparkline
            color="var(--chart-violet, #8b5cd6)"
            values={week.map(
              (index) => upcoming.filter((visit) => visit.date === dateKeyFromToday(index)).length,
            )}
          />
        </div>
        <button
          type="button"
          className="card stat"
          onClick={() => navigate(DOCTOR_ROUTES.appointments)}
        >
          <div className="ic o">
            <Icon name="hg" />
          </div>
          <div>
            <b className="d-num">
              <CountUp value={requests.length} />
            </b>
            <small>Appointment Requests</small>
            <span className="d-trend wa">
              {requests.length ? '↗ Requires action' : 'All answered'}
            </span>
          </div>
          <Sparkline
            color="var(--chart-orange, #e8a93a)"
            values={week.map(
              (index) => requests.filter((visit) => visit.date === dateKeyFromToday(index)).length,
            )}
          />
        </button>
      </section>

      <section className="split">
        <div className="card d-pad">
          <CardHead icon="cald" title="Your Week" text="Choose a day to see its schedule." />
          <WeekStrip
            label="Booked appointments of the next seven days"
            value={day}
            countOn={(key) => bookedOn(key).length}
            onChange={(_, next) => setOffset(String(next))}
          />
          <p className="week-plan">
            <Icon name="cal" />
            <span>
              <b>{ahead.reduce((sum, item) => sum + item.count, 0)} visits in these seven days</b>
              {busiest.count > 0 && (
                <small>
                  Busiest: {dayName(busiest.index)} ({busiest.count})
                </small>
              )}
            </span>
          </p>
        </div>
        {next && nextPatient ? (
          <NextUp
            label="Your next patient"
            when={untilDay(next.date)}
            picture={<PatientAvatar patient={nextPatient} size={62} />}
            title={nextPatient.name}
            text={`${next.type} • ${ageOf(nextPatient.dateOfBirth)} years`}
            facts={[
              { icon: 'cal', text: longDay(next.date) },
              { icon: 'clock', text: next.time },
            ]}
          >
            <button type="button" onClick={() => openModal({ kind: 'visit', id: next.id })}>
              View Details <Icon name="arr" />
            </button>
            <button
              type="button"
              onClick={() => navigate(`${DOCTOR_ROUTES.records}?patient=${nextPatient.id}`)}
            >
              <Icon name="folder" /> Records
            </button>
          </NextUp>
        ) : (
          <NextUp
            label="Your next patient"
            title="No visits ahead"
            text={
              requests.length
                ? `${requests.length} requests are waiting for your answer.`
                : 'New requests will show up here.'
            }
          >
            <button type="button" onClick={() => navigate(DOCTOR_ROUTES.appointments)}>
              Open Appointments <Icon name="arr" />
            </button>
          </NextUp>
        )}
      </section>

      <section className="d-over-main">
        <div className="card d-pad">
          <CardHead
            icon="cal"
            title={offset === '0' ? "Today's Schedule" : `${dayName(Number(offset))}'s Schedule`}
          >
            <button
              type="button"
              className="va"
              onClick={() => navigate(`${DOCTOR_ROUTES.appointments}?view=all`)}
            >
              View All <Icon name="arr" />
            </button>
          </CardHead>
          {schedule.length ? (
            <ul className="d-schedule" key={day}>
              {schedule.slice(0, 4).map((visit) => (
                <li key={visit.id}>
                  <time>{visitRange(visit)}</time>
                  <span>
                    <b>{patientById(visit.patientId)?.name}</b>
                    <small>{visit.type}</small>
                  </span>
                  <VisitStatusTag visit={visit} />
                  <ActionMenu
                    label={`Actions for ${patientById(visit.patientId)?.name}`}
                    items={menuFor(visit)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState image="calendarClock" text="No appointments on this day." />
          )}
          {schedule.length > 4 && (
            <p className="d-rest">+ {schedule.length - 4} more on this day</p>
          )}
        </div>

        <div className="card d-pad">
          <CardHead icon="pulse" title="Recent Activity">
            <button type="button" className="va" onClick={() => openModal({ kind: 'activity' })}>
              View All <Icon name="arr" />
            </button>
          </CardHead>
          <ActivityList items={activity.slice(0, 4)} />
        </div>

        <div className="d-profile">
          <DoctorPhoto className="d-profile-photo" />
          <h3>
            {profile.name} {profile.verification === 'Verified' && <Icon name="seal" />}
          </h3>
          <p>{profile.specialty}</p>
          <p>{profile.qualifications}</p>
          <ul>
            <li>
              <Icon name="pin" /> {profile.address || 'Address not provided'}
            </li>
            <li>
              <span className="d-star">★</span>{' '}
              {profile.reviews
                ? `${profile.rating} (${profile.reviews} reviews)`
                : 'No reviews yet'}
            </li>
            <li>
              <Icon name="case" /> {profile.experience} Years Experience
            </li>
          </ul>
          <button type="button" onClick={() => navigate(DOCTOR_ROUTES.settings)}>
            View Profile <Icon name="arr" />
          </button>
        </div>
      </section>

      <section className="d-over-foot">
        <div className="card d-pad">
          <CardHead icon="bolt" title="Quick Actions" />
          <div className="d-quick">
            {QUICK_ACTIONS.map((action) => (
              <button key={action.path} type="button" onClick={() => navigate(action.path)}>
                <Icon name={action.icon} />
                <span>{action.label}</span>
                <Icon name="arr" />
              </button>
            ))}
          </div>
        </div>

        <div className="card d-pad">
          <CardHead icon="bars" title="Your Appointment Overview">
            <button
              type="button"
              className="va"
              onClick={() => navigate(`${DOCTOR_ROUTES.appointments}?view=all`)}
            >
              View Details <Icon name="arr" />
            </button>
          </CardHead>
          <div className="d-donut-row">
            <div
              className="d-donut"
              role="img"
              aria-label={`${share(completed)}% of appointments completed`}
              style={{
                background: `conic-gradient(var(--pri2) 0 ${share(completed)}%, var(--chart-blue, #2f7de1) 0 ${share(completed + upcoming.length)}%, var(--chart-red, #e5484d) 0)`,
              }}
            >
              <b>
                <span>
                  <CountUp value={share(completed)} />%
                </span>
              </b>
            </div>
            <ul className="d-legend">
              <li>
                <i style={{ background: 'var(--pri2)' }} /> Completed <b>{completed}</b>
              </li>
              <li>
                <i style={{ background: 'var(--chart-blue, #2f7de1)' }} /> Upcoming{' '}
                <b>{upcoming.length}</b>
              </li>
              <li>
                <i style={{ background: 'var(--chart-red, #e5484d)' }} /> Cancelled{' '}
                <b>{cancelled}</b>
              </li>
            </ul>
          </div>
        </div>

        <div className="card d-pad">
          <CardHead icon="bars" title="Quick Stats">
            <Dropdown
              className="dropdown-compact"
              ariaLabel="Period"
              value={period}
              options={PERIODS}
              onChange={setPeriod}
            />
          </CardHead>
          <div className="d-mini">
            <div>
              <Icon name="users" />
              <b>
                <CountUp value={newPatients(Number(period))} />
              </b>
              <small>New Patients</small>
            </div>
            <div>
              <Icon name="cal" />
              <b>
                <CountUp value={inPeriod.length} />
              </b>
              <small>Appointments</small>
            </div>
            <div>
              <Icon name="okc" />
              <b>
                {attended + missed ? `${Math.round((attended / (attended + missed)) * 100)}%` : '-'}
              </b>
              <small>Attendance Rate</small>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
