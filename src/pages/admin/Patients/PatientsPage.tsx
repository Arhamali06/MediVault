import { useState } from 'react';
import {
  AccountTag,
  SearchField,
  SelectField,
  StatGrid,
  UserCell,
} from '../../../components/admin/ui/Bits';
import { DataTable, type Column } from '../../../components/admin/ui/DataTable';
import { ActionMenu } from '../../../components/doctor/ui/ActionMenu';
import { Icon } from '../../../components/patient/icons/Icon';
import { useAdmin } from '../../../context/AdminStore';
import { useAdminActions } from '../../../hooks/useAdminActions';
import type { AdminPatient } from '../../../types/admin';
import { dayOf } from '../../../utils/analytics';
import { dateKeyFromToday } from '../../../utils/dates';
import { formatAgo, formatDay } from '../../../utils/schedule';

const ANY_STATUS = 'All Statuses';
const PERIODS = [
  { value: '0', label: 'Registered any time' },
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: '365', label: 'Last 12 months' },
];

const COLUMNS: Column<AdminPatient>[] = [
  { label: 'Patient', render: (patient) => <UserCell user={patient} /> },
  { label: 'Patient ID', render: (patient) => patient.pid },
  { label: 'Phone', render: (patient) => <span className="a-nowrap">{patient.phone}</span> },
  { label: 'Registered', render: (patient) => formatDay(dayOf(patient.registeredAt)) },
  { label: 'Status', render: (patient) => <AccountTag status={patient.status} /> },
  {
    label: 'Last Login',
    render: (patient) => (patient.lastLoginAt ? formatAgo(patient.lastLoginAt) : 'Never'),
  },
];

export default function PatientsPage() {
  const { patients, openModal } = useAdmin();
  const { menuFor } = useAdminActions();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState(ANY_STATUS);
  const [period, setPeriod] = useState('0');
  const [sort, setSort] = useState('newest');

  const count = (test: (patient: AdminPatient) => boolean) => patients.filter(test).length;
  const registeredIn = (patient: AdminPatient, days: number) =>
    dayOf(patient.registeredAt) > dateKeyFromToday(-days);
  const term = query.trim().toLowerCase();
  const shown = patients
    .filter(
      (patient) =>
        (status === ANY_STATUS || patient.status === status) &&
        (period === '0' || registeredIn(patient, Number(period))) &&
        `${patient.name} ${patient.email} ${patient.pid}`.toLowerCase().includes(term),
    )
    .sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name)
        : (sort === 'newest' ? -1 : 1) * a.registeredAt.localeCompare(b.registeredAt),
    );

  return (
    <>
      <StatGrid
        stats={[
          { icon: 'users', tone: 'g', value: patients.length, label: 'Total Patients' },
          {
            icon: 'okc',
            tone: 'b',
            value: count((patient) => patient.status === 'Active'),
            label: 'Active Patients',
          },
          {
            icon: 'ban',
            tone: 'r',
            value: count((patient) => patient.status === 'Suspended'),
            label: 'Suspended Patients',
          },
          {
            icon: 'user',
            tone: 'v',
            value: count((patient) => registeredIn(patient, 30)),
            label: 'New Registrations',
            hint: 'In the last 30 days',
          },
        ]}
      />
      <section className="d-filters">
        <SearchField label="Search by name, email or ID" value={query} onChange={setQuery} />
        <SelectField
          label="Account status"
          value={status}
          options={[ANY_STATUS, 'Active', 'Inactive', 'Suspended']}
          onChange={setStatus}
        />
        <SelectField
          label="Registration period"
          value={period}
          options={PERIODS}
          onChange={setPeriod}
        />
        <SelectField
          label="Sort by"
          value={sort}
          options={[
            { value: 'newest', label: 'Newest first' },
            { value: 'oldest', label: 'Oldest first' },
            { value: 'name', label: 'Name' },
          ]}
          onChange={setSort}
        />
      </section>
      <p className="d-note a-privacy">
        <Icon name="lock" /> You manage accounts here. Medical records, prescriptions, diagnoses and
        allergies are not available to administrators.
      </p>
      <DataTable
        key={[status, period, term, sort].join('|')}
        noun="patients"
        columns={COLUMNS}
        rows={shown}
        empty="No patients match these filters."
        onClearFilters={() => {
          setQuery('');
          setStatus(ANY_STATUS);
          setPeriod('0');
        }}
        actions={(patient) => (
          <>
            <button
              type="button"
              className="d-plain"
              onClick={() => openModal({ kind: 'user', id: patient.id })}
            >
              <Icon name="eye" /> View Profile
            </button>
            <ActionMenu label={`More actions for ${patient.name}`} items={menuFor(patient)} />
          </>
        )}
      />
    </>
  );
}
