import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuditList, RoleTag, StatGrid, UserAvatar } from '../../../components/admin/ui/Bits';
import { Donut, Legend, TimeChart, type Series } from '../../../components/admin/ui/Charts';
import { PeriodPicker, usePeriod } from '../../../components/admin/ui/PeriodPicker';
import { Banner, BannerIcon, CardHead } from '../../../components/doctor/ui/Bits';
import { Icon } from '../../../components/patient/icons/Icon';
import type { IconName } from '../../../components/patient/icons/iconNames';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import { NextUp } from '../../../components/patient/ui/NextUp';
import { useAdmin } from '../../../context/AdminStore';
import { CHART } from '../../../data/adminOptions';
import { ADMIN_ROUTES } from '../../../routes/paths';
import {
  bucketsOf,
  countIn,
  dayOf,
  growth,
  percent,
  totalAt,
  trend,
  unitFor,
} from '../../../utils/analytics';
import { dateKeyFromToday } from '../../../utils/dates';
import { formatAgo } from '../../../utils/schedule';
import { verificationSlices, visitSlices } from '../Analytics/slices';

const COMPARE = [
  { label: 'Last 7 days', value: '7' },
  { label: 'Last 30 days', value: '30' },
  { label: 'Last 90 days', value: '90' },
];
const QUICK_ACTIONS: { icon: IconName; label: string; path: string }[] = [
  { icon: 'shk', label: 'Verify Doctor', path: `${ADMIN_ROUTES.doctors}?tab=pending` },
  { icon: 'users', label: 'Manage Users', path: ADMIN_ROUTES.users },
  { icon: 'bars', label: 'View Reports', path: ADMIN_ROUTES.analytics },
  { icon: 'bellp', label: 'Notifications', path: ADMIN_ROUTES.notifications },
];

function Growth({ value }: { value: number | null }) {
  if (value === null) return <>New in this period</>;
  return (
    <>
      <em>
        {value > 0 ? '↑ +' : ''}
        {value.toFixed(1)}%
      </em>{' '}
      in this period
    </>
  );
}

export default function OverviewPage() {
  const navigate = useNavigate();
  const { profile, patients, doctors, users, visits, audit, openModal } = useAdmin();
  const [compare, setCompare] = useState('30');
  const period = usePeriod();
  const days = Number(compare);

  const patientDays = patients.map((item) => dayOf(item.registeredAt));
  const doctorDays = doctors.map((item) => dayOf(item.registeredAt));
  const bookedDays = visits.map((item) => dayOf(item.bookedAt));
  const pending = doctors.filter((item) => item.verification === 'Pending');
  const queue = [...pending].sort((a, b) =>
    a.application.submittedAt.localeCompare(b.application.submittedAt),
  );
  const waiting = pending.filter(
    (item) => dayOf(item.application.submittedAt) <= dateKeyFromToday(-3),
  ).length;
  const active = users.filter((item) => item.status === 'Active');
  const suspended = users.filter((item) => item.status === 'Suspended');
  const suspendedOn = suspended.map((user) => {
    const entry = audit.find(
      (item) => item.kind === 'account-suspended' && item.userId === user.id,
    );
    return entry ? dayOf(entry.at) : dayOf(user.registeredAt);
  });
  const recentlySuspended = suspendedOn.filter((day) => day > dateKeyFromToday(-days)).length;

  const buckets = bucketsOf(period.range, unitFor(period.range));
  const series: Series[] = [
    { name: 'Patients', color: CHART.green, values: totalAt(patientDays, buckets) },
    { name: 'Doctors', color: CHART.blue, values: totalAt(doctorDays, buckets) },
  ];
  const added = [countIn(patientDays, buckets), countIn(doctorDays, buckets)];
  const verified = doctors.filter((item) => item.verification === 'Verified').length;
  const newest = [...users]
    .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))
    .slice(0, 4);

  return (
    <>
      <Banner
        heading
        icon={<BannerIcon name="person" />}
        title={`Welcome\u00a0back, ${profile.name === 'Super Admin' ? 'Admin' : profile.name}!`}
        text="Manage your healthcare platform with confidence."
      >
        <div className="d-day">
          <Icon name="cal" />
          <div>
            <Dropdown
              ariaLabel="Period the cards compare with"
              value={compare}
              options={COMPARE}
              onChange={setCompare}
            />
            <small>
              {new Date().toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </small>
          </div>
        </div>
      </Banner>

      <StatGrid
        stats={[
          {
            icon: 'users',
            tone: 'g',
            value: patients.length,
            label: 'Total Patients',
            hint: <Growth value={growth(patientDays, days)} />,
            trend: { values: trend(patientDays, days), color: CHART.green },
            onClick: () => navigate(ADMIN_ROUTES.patients),
          },
          {
            icon: 'steth',
            tone: 'b',
            value: doctors.length,
            label: 'Total Doctors',
            hint: <Growth value={growth(doctorDays, days)} />,
            trend: { values: trend(doctorDays, days), color: CHART.blue },
            onClick: () => navigate(ADMIN_ROUTES.doctors),
          },
          {
            icon: 'clock',
            tone: 'o',
            value: pending.length,
            label: 'Pending Approvals',
            hint: pending.length
              ? waiting
                ? `${waiting} waiting for 3+ days`
                : 'Requires your action'
              : 'All reviewed',
            trend: {
              values: trend(
                pending.map((item) => dayOf(item.application.submittedAt)),
                days,
              ),
              color: CHART.orange,
            },
            onClick: () => navigate(`${ADMIN_ROUTES.doctors}?tab=pending`),
          },
          {
            icon: 'cal',
            tone: 'v',
            value: visits.length,
            label: 'Total Appointments',
            hint: <Growth value={growth(bookedDays, days)} />,
            trend: { values: trend(bookedDays, days), color: CHART.violet },
            onClick: () => navigate(ADMIN_ROUTES.appointments),
          },
          {
            icon: 'okc',
            tone: 'g',
            value: active.length,
            label: 'Active Users',
            hint: `${percent(active.length, users.length)}% of all accounts`,
            trend: {
              values: trend(
                active.map((item) => dayOf(item.registeredAt)),
                days,
              ),
              color: CHART.green,
            },
            onClick: () => navigate(`${ADMIN_ROUTES.users}?status=Active`),
          },
          {
            icon: 'ban',
            tone: 'r',
            value: suspended.length,
            label: 'Suspended Accounts',
            hint: recentlySuspended ? `${recentlySuspended} in this period` : 'None in this period',
            trend: { values: trend(suspendedOn, days), color: CHART.red },
            onClick: () => navigate(`${ADMIN_ROUTES.users}?status=Suspended`),
          },
        ]}
      />

      <NextUp
        wide
        label={pending.length ? 'Waiting for you' : 'All caught up'}
        when={waiting ? `${waiting} for 3+ days` : undefined}
        picture={
          pending.length ? (
            <span className="next-faces">
              {queue.slice(0, 4).map((doctor) => (
                <UserAvatar key={doctor.id} user={doctor} size={48} />
              ))}
            </span>
          ) : undefined
        }
        title={
          pending.length
            ? `${pending.length} doctor${pending.length === 1 ? '' : 's'} to verify`
            : 'No doctor is waiting for verification'
        }
        text={
          queue.length
            ? `${queue[0].name} has waited the longest (${formatAgo(queue[0].application.submittedAt)}).`
            : 'New applications will show up here.'
        }
      >
        {queue.length > 0 && (
          <button type="button" onClick={() => openModal({ kind: 'review', id: queue[0].id })}>
            Review First <Icon name="arr" />
          </button>
        )}
        <button
          type="button"
          onClick={() =>
            navigate(queue.length ? `${ADMIN_ROUTES.doctors}?tab=pending` : ADMIN_ROUTES.doctors)
          }
        >
          {queue.length ? 'See All' : 'Open Doctors'}
        </button>
      </NextUp>

      <section className="a-over-main">
        <div className="card d-pad">
          <CardHead icon="bars" title="Platform Growth Overview">
            <PeriodPicker value={period} />
          </CardHead>
          <Legend series={series} />
          <TimeChart
            kind="line"
            label="Registered patients and doctors"
            labels={buckets.map((bucket) => bucket.label)}
            series={series}
            details={(index) => [`New: ${added[0][index]} patients, ${added[1][index]} doctors`]}
          />
        </div>

        <div className="card d-pad a-column">
          <CardHead icon="shk" title="Doctor Verification" />
          <Donut
            slices={verificationSlices(doctors)}
            value={`${percent(verified, doctors.length)}%`}
            caption="Verified"
          />
          <button
            type="button"
            className="d-view a-wide"
            onClick={() => navigate(ADMIN_ROUTES.doctors)}
          >
            View Details <Icon name="arr" />
          </button>
        </div>

        <div className="card d-pad a-column">
          <CardHead icon="cal" title="Appointments Status" />
          <Donut
            slices={visitSlices(visits)}
            value={visits.length.toLocaleString()}
            caption="Total"
          />
          <button
            type="button"
            className="d-view a-wide"
            onClick={() => navigate(ADMIN_ROUTES.appointments)}
          >
            View All Appointments <Icon name="arr" />
          </button>
        </div>
      </section>

      <section className="a-over-foot">
        <div className="card d-pad">
          <CardHead icon="user" title="Recent Registrations">
            <button type="button" className="va" onClick={() => navigate(ADMIN_ROUTES.users)}>
              View All <Icon name="arr" />
            </button>
          </CardHead>
          <ul className="a-recent">
            {newest.map((user) => (
              <li key={user.id}>
                <button type="button" onClick={() => openModal({ kind: 'user', id: user.id })}>
                  <UserAvatar user={user} size={42} />
                  <span>
                    <b>{user.name}</b>
                    <small>{user.email}</small>
                  </span>
                  <RoleTag role={user.role} />
                  <time dateTime={user.registeredAt}>{formatAgo(user.registeredAt)}</time>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="card d-pad">
          <CardHead icon="bolt" title="Recent System Activity">
            <button type="button" className="va" onClick={() => navigate(ADMIN_ROUTES.activity)}>
              View All <Icon name="arr" />
            </button>
          </CardHead>
          <AuditList entries={audit.slice(0, 4)} />
        </div>

        <div className="card d-pad">
          <CardHead icon="send" title="Quick Actions" />
          <div className="a-quick">
            {QUICK_ACTIONS.map((action) => (
              <button key={action.label} type="button" onClick={() => navigate(action.path)}>
                <Icon name={action.icon} />
                <span>{action.label}</span>
                <Icon name="arr" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
