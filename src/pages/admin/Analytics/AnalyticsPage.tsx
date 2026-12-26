import { useMemo, useState } from 'react';
import { SelectField, StatGrid, Tabs } from '../../../components/admin/ui/Bits';
import {
  BarList,
  Donut,
  Legend,
  TimeChart,
  type Series,
} from '../../../components/admin/ui/Charts';
import { PeriodPicker, usePeriod } from '../../../components/admin/ui/PeriodPicker';
import { CardHead } from '../../../components/doctor/ui/Bits';
import { Icon } from '../../../components/patient/icons/Icon';
import type { IconName } from '../../../components/patient/icons/iconNames';
import { useAdmin } from '../../../context/AdminStore';
import { CHART } from '../../../data/adminOptions';
import {
  bucketsOf,
  countIn,
  dayOf,
  inRange,
  percent,
  totalAt,
  unitFor,
  type Unit,
} from '../../../utils/analytics';
import { showMoment, todayKey } from '../../../utils/dates';
import { downloadCsv } from '../../../utils/downloadCsv';
import { formatDay } from '../../../utils/schedule';
import { createReport, type ReportKind } from './reports';
import { accountSlices, verificationSlices, visitSlices } from './slices';

type Tab = 'users' | 'appointments' | 'doctors' | 'reports';
const TABS: { value: Tab; label: string; icon: IconName }[] = [
  { value: 'users', label: 'Users', icon: 'users' },
  { value: 'appointments', label: 'Appointments', icon: 'cal' },
  { value: 'doctors', label: 'Doctors', icon: 'steth' },
  { value: 'reports', label: 'Reports', icon: 'file' },
];
const REPORTS: { kind: ReportKind; label: string; text: string; icon: IconName }[] = [
  {
    kind: 'users',
    label: 'User Statistics',
    text: 'Registrations and account status',
    icon: 'users',
  },
  {
    kind: 'appointments',
    label: 'Appointment Statistics',
    text: 'Bookings by period and status',
    icon: 'cal',
  },
  {
    kind: 'verification',
    label: 'Doctor Verification',
    text: 'Applications and decisions',
    icon: 'shk',
  },
  {
    kind: 'activity',
    label: 'Platform Activity',
    text: 'Events from the audit log',
    icon: 'pulse',
  },
];

export default function AnalyticsPage() {
  const { patients, doctors, users, visits, audit, notify } = useAdmin();
  const [tab, setTab] = useState<Tab>('users');
  const [group, setGroup] = useState('auto');
  const [kind, setKind] = useState<ReportKind>('users');
  const period = usePeriod();
  const { range } = period;

  const unit: Unit = group === 'auto' ? unitFor(range) : (group as Unit);
  const buckets = bucketsOf(range, unit);
  const labels = buckets.map((bucket) => bucket.label);
  const valid = buckets.length > 0;

  const patientDays = patients.map((item) => dayOf(item.registeredAt));
  const doctorDays = doctors.map((item) => dayOf(item.registeredAt));
  const newPatients = countIn(patientDays, buckets);
  const newDoctors = countIn(doctorDays, buckets);
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  const growthSeries: Series[] = [
    { name: 'Patients', color: CHART.green, values: totalAt(patientDays, buckets) },
    { name: 'Doctors', color: CHART.blue, values: totalAt(doctorDays, buckets) },
  ];

  const booked = valid ? visits.filter((visit) => inRange(dayOf(visit.bookedAt), range)) : [];
  const bookedDays = booked.map((visit) => dayOf(visit.bookedAt));
  const heldDays = visits
    .filter((visit) => visit.status === 'Completed')
    .map((visit) => visit.date);
  const completed = booked.filter((visit) => visit.status === 'Completed').length;
  const busiest = [...new Set(booked.map((visit) => visit.doctorName))]
    .map<[string, number]>((name) => [
      name,
      booked.filter((visit) => visit.doctorName === name).length,
    ])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7);

  const specialties = [...new Set(doctors.map((doctor) => doctor.specialty))]
    .map<[string, number]>((name) => [
      name,
      doctors.filter((doctor) => doctor.specialty === name).length,
    ])
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const decided = (verification: 'Verified' | 'Rejected') =>
    doctors.filter(
      (doctor) =>
        doctor.verification === verification &&
        inRange(dayOf(doctor.application.reviewedAt), range),
    );
  const approved = decided('Verified');
  const rejected = decided('Rejected');
  const verified = doctors.filter((doctor) => doctor.verification === 'Verified').length;
  const active = users.filter((user) => user.status === 'Active').length;

  const report = useMemo(
    () => createReport(kind, { patients, doctors, visits, audit }, range, unit),
    [kind, patients, doctors, visits, audit, range, unit],
  );
  const exportCsv = () => {
    downloadCsv(`medivault-${kind}-report-${todayKey()}.csv`, report.header, report.rows);
    notify(`${report.title} exported.`);
  };
  const print = () => {
    // The browser suggests the page title as the name of the PDF.
    const { title } = document;
    document.title = `MediVault ${report.title} ${todayKey()}`;
    window.print();
    document.title = title;
  };

  const chart = (label: string, name: string, color: string, values: number[]) => (
    <TimeChart kind="bar" label={label} labels={labels} series={[{ name, color, values }]} />
  );

  return (
    <>
      <div className="a-bar">
        <Tabs<Tab> label="Analytics" value={tab} onChange={setTab} tabs={TABS} />
        <div className="a-analytics-filter">
          <PeriodPicker value={period} />
          <SelectField
            label="Group by"
            value={group}
            options={[
              { value: 'auto', label: 'Group: automatic' },
              { value: 'month', label: 'Group: monthly' },
              { value: 'year', label: 'Group: yearly' },
            ]}
            onChange={setGroup}
          />
        </div>
      </div>

      {tab === 'users' && (
        <>
          <StatGrid
            stats={[
              { icon: 'users', tone: 'g', value: patients.length, label: 'Total Patients' },
              { icon: 'steth', tone: 'b', value: doctors.length, label: 'Total Doctors' },
              {
                icon: 'plus',
                tone: 'v',
                value: sum(newPatients) + sum(newDoctors),
                label: 'New Registrations',
                hint: 'In this period',
              },
              {
                icon: 'okc',
                tone: 'g',
                value: `${percent(active, users.length)}%`,
                label: 'Active Accounts',
              },
            ]}
          />
          <section className="a-two">
            <div className="card d-pad a-span">
              <CardHead
                icon="pulse"
                title="Registered Users"
                text="Total at the end of each period"
              >
                <Legend series={growthSeries} />
              </CardHead>
              <TimeChart
                kind="line"
                label="Registered patients and doctors"
                labels={labels}
                series={growthSeries}
              />
            </div>
            <div className="card d-pad">
              <CardHead icon="user" title="Patient Registrations" text="New patients per period" />
              {chart('New patients', 'New patients', CHART.green, newPatients)}
            </div>
            <div className="card d-pad">
              <CardHead icon="steth" title="Doctor Registrations" text="New doctors per period" />
              {chart('New doctors', 'New doctors', CHART.blue, newDoctors)}
            </div>
            <div className="card d-pad a-span">
              <CardHead
                icon="shield"
                title="Active and Suspended Users"
                text="All accounts today"
              />
              <Donut
                slices={accountSlices(users)}
                value={users.length.toLocaleString()}
                caption="Accounts"
              />
            </div>
          </section>
        </>
      )}

      {tab === 'appointments' && (
        <>
          <StatGrid
            stats={[
              { icon: 'cal', tone: 'v', value: visits.length, label: 'Total Appointments' },
              {
                icon: 'plus',
                tone: 'b',
                value: booked.length,
                label: 'Booked',
                hint: 'In this period',
              },
              {
                icon: 'okc',
                tone: 'g',
                value: `${percent(completed, booked.length)}%`,
                label: 'Completed',
                hint: 'Of those booked',
              },
              {
                icon: 'ban',
                tone: 'r',
                value: booked.filter((visit) => ['Cancelled', 'Rejected'].includes(visit.status))
                  .length,
                label: 'Cancelled or Rejected',
                hint: 'Of those booked',
              },
            ]}
          />
          <section className="a-two">
            <div className="card d-pad">
              <CardHead icon="bars" title="Booked Appointments" text="By the day of booking" />
              {chart('Booked appointments', 'Booked', CHART.violet, countIn(bookedDays, buckets))}
            </div>
            <div className="card d-pad">
              <CardHead icon="okc" title="Completed Appointments" text="By the appointment date" />
              {chart(
                'Completed appointments',
                'Completed',
                CHART.green,
                countIn(heldDays, buckets),
              )}
            </div>
            <div className="card d-pad">
              <CardHead icon="cal" title="Status Distribution" text="Booked in this period" />
              <Donut
                slices={visitSlices(booked)}
                value={booked.length.toLocaleString()}
                caption="Booked"
              />
            </div>
            <div className="card d-pad">
              <CardHead icon="steth" title="Appointments per Doctor" text="Booked in this period" />
              <BarList bars={busiest} color={CHART.violet} />
            </div>
          </section>
        </>
      )}

      {tab === 'doctors' && (
        <>
          <StatGrid
            stats={[
              { icon: 'steth', tone: 'b', value: doctors.length, label: 'Total Doctors' },
              { icon: 'shk', tone: 'g', value: verified, label: 'Verified Doctors' },
              {
                icon: 'okc',
                tone: 'v',
                value: approved.length,
                label: 'Approved',
                hint: 'In this period',
              },
              {
                icon: 'ban',
                tone: 'r',
                value: rejected.length,
                label: 'Rejected',
                hint: 'In this period',
              },
            ]}
          />
          <section className="a-two">
            <div className="card d-pad">
              <CardHead icon="bars" title="Doctors by Specialization" text="All doctors today" />
              <BarList bars={specialties} color={CHART.blue} />
            </div>
            <div className="card d-pad">
              <CardHead icon="shk" title="Verification Status" text="All doctors today" />
              <Donut
                slices={verificationSlices(doctors)}
                value={`${percent(verified, doctors.length)}%`}
                caption="Verified"
              />
            </div>
            <div className="card d-pad">
              <CardHead icon="steth" title="Doctor Registrations" text="New doctors per period" />
              {chart('New doctors', 'New doctors', CHART.blue, newDoctors)}
            </div>
            <div className="card d-pad">
              <CardHead icon="okc" title="Approved Doctors" text="By the day of the decision" />
              {chart(
                'Approved doctors',
                'Approved',
                CHART.green,
                countIn(
                  approved.map((doctor) => dayOf(doctor.application.reviewedAt)),
                  buckets,
                ),
              )}
            </div>
          </section>
        </>
      )}

      {tab === 'reports' && (
        <>
          <section className="a-reports" role="group" aria-label="Report">
            {REPORTS.map((item) => (
              <button
                key={item.kind}
                type="button"
                className={item.kind === kind ? 'on' : undefined}
                aria-pressed={item.kind === kind}
                onClick={() => setKind(item.kind)}
              >
                <Icon name={item.icon} />
                <span>
                  <b>{item.label}</b>
                  <small>{item.text}</small>
                </span>
              </button>
            ))}
          </section>
          <section className="card d-pad a-report">
            <div className="a-report-head">
              <div>
                <h2>{report.title}</h2>
                <small>
                  {valid
                    ? `${formatDay(range.from)} to ${formatDay(range.to)}, created ${showMoment(new Date().toISOString())}`
                    : 'Choose a start date that is before the end date.'}
                </small>
              </div>
              <div className="a-report-tools">
                <button type="button" className="d-yes" disabled={!valid} onClick={exportCsv}>
                  <Icon name="dl" /> Export CSV
                </button>
                <button type="button" className="d-plain" disabled={!valid} onClick={print}>
                  <Icon name="file" /> Export PDF
                </button>
              </div>
            </div>
            {valid && (
              <>
                <dl className="a-summary">
                  {report.summary.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value.toLocaleString()}</dd>
                    </div>
                  ))}
                </dl>
                <div className="a-report-table">
                  <table>
                    <thead>
                      <tr>
                        {report.header.map((name) => (
                          <th key={name}>{name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {report.rows.map((row, index) => (
                        <tr key={index}>
                          {row.map((cell, column) => (
                            <td
                              key={column}
                              className={typeof cell === 'number' ? 'num' : undefined}
                            >
                              {typeof cell === 'number' ? cell.toLocaleString() : cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!report.rows.length && <p className="empty">Nothing happened in this period.</p>}
              </>
            )}
          </section>
          <p className="d-note a-gap">
            Export PDF opens the print window of your browser: choose &quot;Save as PDF&quot; there.
            Reports hold counts and account data, never medical data.
          </p>
        </>
      )}
    </>
  );
}
