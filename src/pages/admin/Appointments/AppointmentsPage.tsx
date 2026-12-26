import { useState } from 'react';
import {
  DateField,
  SearchField,
  SelectField,
  StatGrid,
  VisitTag,
} from '../../../components/admin/ui/Bits';
import { DataTable, type Column } from '../../../components/admin/ui/DataTable';
import { Icon } from '../../../components/patient/icons/Icon';
import { useAdmin } from '../../../context/AdminStore';
import type { AdminVisit, VisitStatus } from '../../../types/admin';
import { dayOf, inRange } from '../../../utils/analytics';
import { bySoonest } from '../../../utils/careStatus';
import { formatDay } from '../../../utils/schedule';

const ALL = 'All Appointments';
const STATUSES: VisitStatus[] = [
  'Pending',
  'Accepted',
  'Rejected',
  'Completed',
  'Cancelled',
  'No-show',
  'Expired',
];

const nowrap = (text: string) => <span className="a-nowrap">{text}</span>;
const COLUMNS: Column<AdminVisit>[] = [
  { label: 'ID', render: (visit) => <b className="a-nowrap">{visit.code}</b> },
  { label: 'Patient', render: (visit) => visit.patientName },
  {
    label: 'Doctor',
    render: (visit) => (
      <>
        {visit.doctorName}
        <small className="a-line">{visit.specialty}</small>
      </>
    ),
  },
  { label: 'Date', render: (visit) => nowrap(formatDay(visit.date)) },
  { label: 'Time', render: (visit) => nowrap(visit.time) },
  { label: 'Booked On', render: (visit) => nowrap(formatDay(dayOf(visit.bookedAt))) },
  { label: 'Status', render: (visit) => <VisitTag status={visit.status} /> },
];

export default function AppointmentsPage() {
  const { visits, openModal } = useAdmin();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<string>(ALL);
  const [range, setRange] = useState({ from: '', to: '' });
  const [sort, setSort] = useState('latest');

  const count = (wanted: VisitStatus) => visits.filter((visit) => visit.status === wanted).length;
  const term = query.trim().toLowerCase();
  const shown = visits
    .filter(
      (visit) =>
        (status === ALL || visit.status === status) &&
        inRange(visit.date, range) &&
        `${visit.code} ${visit.patientName} ${visit.doctorName} ${visit.specialty}`
          .toLowerCase()
          .includes(term),
    )
    .sort((a, b) => {
      if (sort === 'booked') return b.bookedAt.localeCompare(a.bookedAt);
      if (sort === 'patient') return a.patientName.localeCompare(b.patientName);
      return sort === 'earliest' ? bySoonest(a, b) : bySoonest(b, a);
    });

  return (
    <>
      <StatGrid
        stats={[
          { icon: 'cal', tone: 'v', value: visits.length, label: 'Total Appointments' },
          { icon: 'hg', tone: 'o', value: count('Pending'), label: 'Pending' },
          { icon: 'okc', tone: 'g', value: count('Accepted'), label: 'Accepted' },
          { icon: 'check', tone: 'b', value: count('Completed'), label: 'Completed' },
          { icon: 'ban', tone: 'r', value: count('Cancelled'), label: 'Cancelled' },
        ]}
      />
      <section className="d-filters">
        <SearchField label="Search by patient, doctor or ID" value={query} onChange={setQuery} />
        <SelectField
          label="Appointment status"
          value={status}
          options={[ALL, ...STATUSES]}
          onChange={setStatus}
        />
        <DateField
          label="From"
          value={range.from}
          max={range.to}
          onChange={(from) => setRange({ ...range, from })}
        />
        <DateField
          label="To"
          value={range.to}
          min={range.from}
          onChange={(to) => setRange({ ...range, to })}
        />
        <SelectField
          label="Sort by"
          value={sort}
          options={[
            { value: 'latest', label: 'Latest date first' },
            { value: 'earliest', label: 'Earliest date first' },
            { value: 'booked', label: 'Recently booked' },
            { value: 'patient', label: 'Patient name' },
          ]}
          onChange={setSort}
        />
      </section>
      <DataTable
        key={[status, range.from, range.to, term, sort].join('|')}
        noun="appointments"
        columns={COLUMNS}
        rows={shown}
        empty="No appointments match these filters."
        onClearFilters={() => {
          setQuery('');
          setStatus(ALL);
          setRange({ from: '', to: '' });
        }}
        actions={(visit) => (
          <button
            type="button"
            className="d-plain"
            aria-label={`View appointment ${visit.code}`}
            onClick={() => openModal({ kind: 'visit', id: visit.id })}
          >
            <Icon name="eye" /> View
          </button>
        )}
      />
    </>
  );
}
