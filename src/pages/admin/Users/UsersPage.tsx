import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AccountTag,
  RoleTag,
  SearchField,
  SelectField,
  StatGrid,
  Tabs,
  UserCell,
} from '../../../components/admin/ui/Bits';
import { DataTable, type Column } from '../../../components/admin/ui/DataTable';
import { ActionMenu } from '../../../components/doctor/ui/ActionMenu';
import { Icon } from '../../../components/patient/icons/Icon';
import { useAdmin } from '../../../context/AdminStore';
import { useAdminActions } from '../../../hooks/useAdminActions';
import type { AdminUser } from '../../../types/admin';
import { downloadCsv } from '../../../utils/downloadCsv';
import { dayOf, percent } from '../../../utils/analytics';
import { todayKey } from '../../../utils/dates';
import { formatAgo, formatDay } from '../../../utils/schedule';

const ANY_STATUS = 'All Statuses';
const STATUSES = [ANY_STATUS, 'Active', 'Inactive', 'Suspended'];
const ANY_ROLE = 'All Roles';
type Tab = 'all' | 'Patient' | 'Doctor';

const COLUMNS: Column<AdminUser>[] = [
  { label: 'User', render: (user) => <UserCell user={user} /> },
  { label: 'Phone', render: (user) => <span className="a-nowrap">{user.phone}</span> },
  { label: 'Role', render: (user) => <RoleTag role={user.role} /> },
  { label: 'Status', render: (user) => <AccountTag status={user.status} /> },
  { label: 'Registered', render: (user) => formatDay(dayOf(user.registeredAt)) },
  {
    label: 'Last Login',
    render: (user) => (user.lastLoginAt ? formatAgo(user.lastLoginAt) : 'Never'),
  },
];

export default function UsersPage() {
  const { users, patients, doctors, openModal, notify } = useAdmin();
  const { menuFor, changeStatus } = useAdminActions();
  const [params, setParams] = useSearchParams();
  const linked = params.get('status') ?? '';
  const status = STATUSES.includes(linked) ? linked : ANY_STATUS;
  const setStatus = (value: string) =>
    setParams(value === ANY_STATUS ? {} : { status: value }, {
      replace: true,
      preventScrollReset: true,
    });
  const [tab, setTab] = useState<Tab>('all');
  const [role, setRole] = useState(ANY_ROLE);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const [chosen, setChosen] = useState<string[]>([]);

  const term = query.trim().toLowerCase();
  const digits = term.replace(/\D/g, '');
  const isPhone = /^[+\d\s()-]+$/.test(term) && digits !== '';
  const wantedRole = tab === 'all' ? role : tab;
  const shown = users
    .filter(
      (user) =>
        (wantedRole === ANY_ROLE || user.role === wantedRole) &&
        (status === ANY_STATUS || user.status === status) &&
        (`${user.name} ${user.email}`.toLowerCase().includes(term) ||
          (isPhone && user.phone.replace(/\D/g, '').includes(digits))),
    )
    .sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name)
        : (sort === 'newest' ? -1 : 1) * a.registeredAt.localeCompare(b.registeredAt),
    );
  // Only what is still visible counts as selected, so a filter never leaves a hidden selection.
  const selected = shown.filter((user) => chosen.includes(user.id));
  const active = users.filter((user) => user.status === 'Active').length;

  const clearFilters = () => {
    setQuery('');
    setRole(ANY_ROLE);
    setStatus(ANY_STATUS);
  };
  const exportUsers = () => {
    const list = selected.length ? selected : shown;
    if (!list.length) {
      notify('There are no users to export.');
      return;
    }
    downloadCsv(
      `medivault-users-${todayKey()}.csv`,
      ['Name', 'Email', 'Phone', 'Role', 'Status', 'Registered', 'Last login'],
      list.map((user) => [
        user.name,
        user.email,
        user.phone,
        user.role,
        user.status,
        dayOf(user.registeredAt),
        user.lastLoginAt ? dayOf(user.lastLoginAt) : 'Never',
      ]),
    );
    notify(`${list.length} user${list.length === 1 ? '' : 's'} exported.`);
  };

  return (
    <>
      <StatGrid
        stats={[
          { icon: 'users', tone: 'g', value: users.length, label: 'Total Users' },
          { icon: 'user', tone: 'b', value: patients.length, label: 'Total Patients' },
          { icon: 'steth', tone: 'v', value: doctors.length, label: 'Total Doctors' },
          {
            icon: 'okc',
            tone: 'g',
            value: active,
            label: 'Active Users',
            hint: `${percent(active, users.length)}% of all accounts`,
          },
        ]}
      />
      <Tabs<Tab>
        label="User category"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'all', label: 'All Users', icon: 'users', count: users.length },
          { value: 'Patient', label: 'Patients', icon: 'user', count: patients.length },
          { value: 'Doctor', label: 'Doctors', icon: 'steth', count: doctors.length },
        ]}
      />
      <section className="d-filters">
        <SearchField
          label="Search by name, email or phone number"
          value={query}
          onChange={setQuery}
        />
        {tab === 'all' && (
          <SelectField
            label="Role"
            value={role}
            options={[
              ANY_ROLE,
              { value: 'Patient', label: 'Patients' },
              { value: 'Doctor', label: 'Doctors' },
            ]}
            onChange={setRole}
          />
        )}
        <SelectField
          label="Account status"
          value={status}
          options={STATUSES}
          onChange={setStatus}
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
        <button type="button" className="d-plain a-tool" onClick={exportUsers}>
          <Icon name="dl" /> {selected.length ? 'Export selected' : 'Export CSV'}
        </button>
      </section>

      {selected.length > 0 && (
        <div className="a-bulk" role="status">
          <b>
            {selected.length} user{selected.length === 1 ? '' : 's'} selected
          </b>
          <button
            type="button"
            className="d-yes"
            onClick={() => changeStatus(selected, 'Active', () => setChosen([]))}
          >
            <Icon name="okc" /> Reactivate
          </button>
          <button
            type="button"
            className="d-no"
            onClick={() => changeStatus(selected, 'Suspended', () => setChosen([]))}
          >
            <Icon name="ban" /> Suspend
          </button>
          <button type="button" className="d-plain" onClick={() => setChosen([])}>
            Clear selection
          </button>
        </div>
      )}

      <DataTable
        key={[tab, role, status, term, sort].join('|')}
        noun="users"
        columns={COLUMNS}
        rows={shown}
        empty="No users match these filters."
        onClearFilters={clearFilters}
        selection={{
          ids: selected.map((user) => user.id),
          onChange: setChosen,
          nameOf: (user) => user.name,
        }}
        actions={(user) => (
          <>
            <button
              type="button"
              className="d-plain"
              onClick={() => openModal({ kind: 'user', id: user.id })}
            >
              <Icon name="eye" /> View Details
            </button>
            <ActionMenu label={`More actions for ${user.name}`} items={menuFor(user)} />
          </>
        )}
      />
    </>
  );
}
