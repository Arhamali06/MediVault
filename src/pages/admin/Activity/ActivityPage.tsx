import { useState } from 'react';
import {
  AuditIcon,
  DateField,
  SearchField,
  SelectField,
  StatGrid,
} from '../../../components/admin/ui/Bits';
import { DataTable, type Column } from '../../../components/admin/ui/DataTable';
import { Icon } from '../../../components/patient/icons/Icon';
import { ADMIN_ID } from '../../../config/roles';
import { useAdmin } from '../../../context/AdminStore';
import { AUDIT_CATEGORIES, AUDIT_KINDS, type AuditCategory } from '../../../data/adminOptions';
import type { AuditEntry } from '../../../types/clinic';
import { dayOf, inRange } from '../../../utils/analytics';
import { showMoment, todayKey } from '../../../utils/dates';
import { downloadCsv } from '../../../utils/downloadCsv';

const ALL = 'All Activities';

export default function ActivityPage() {
  const { audit, profile, userById, openModal, notify } = useAdmin();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>(ALL);
  const [range, setRange] = useState({ from: '', to: '' });
  const [sort, setSort] = useState('newest');

  const nameOf = (id: string): string =>
    id === ADMIN_ID ? `${profile.name} (Admin)` : id ? (userById(id)?.name ?? 'Unknown') : '-';
  const count = (wanted: AuditCategory) =>
    audit.filter((entry) => AUDIT_KINDS[entry.kind].category === wanted).length;
  const statusChanges = audit.filter((entry) =>
    ['account-suspended', 'account-reactivated'].includes(entry.kind),
  ).length;

  const term = query.trim().toLowerCase();
  const matching = audit.filter((entry) => {
    const { title, category: group } = AUDIT_KINDS[entry.kind];
    return (
      (category === ALL || group === category) &&
      inRange(dayOf(entry.at), range) &&
      (!term ||
        `${title} ${entry.detail} ${nameOf(entry.actorId)} ${nameOf(entry.userId)}`
          .toLowerCase()
          .includes(term))
    );
  });
  const shown = sort === 'newest' ? matching : [...matching].reverse();

  const columns: Column<AuditEntry>[] = [
    {
      label: 'Activity',
      render: (entry) => (
        <div className="a-activity">
          <AuditIcon entry={entry} />
          <span>
            <b>{AUDIT_KINDS[entry.kind].title}</b>
            <small className="a-line">{entry.detail}</small>
          </span>
        </div>
      ),
    },
    { label: 'Performed By', render: (entry) => nameOf(entry.actorId) },
    { label: 'Related User', render: (entry) => nameOf(entry.userId) },
    { label: 'Category', render: (entry) => AUDIT_KINDS[entry.kind].category },
    {
      label: 'Date and Time',
      render: (entry) => <span className="a-nowrap">{showMoment(entry.at)}</span>,
    },
  ];
  const exportLog = () => {
    if (!shown.length) {
      notify('There are no activities to export.');
      return;
    }
    downloadCsv(
      `medivault-activity-${todayKey()}.csv`,
      ['Activity', 'Description', 'Performed by', 'Related user', 'Category', 'Date and time'],
      shown.map((entry) => [
        AUDIT_KINDS[entry.kind].title,
        entry.detail,
        nameOf(entry.actorId),
        nameOf(entry.userId),
        AUDIT_KINDS[entry.kind].category,
        showMoment(entry.at),
      ]),
    );
    notify(`${shown.length} activities exported.`);
  };

  return (
    <>
      <StatGrid
        stats={[
          { icon: 'pulse', tone: 'g', value: audit.length, label: 'Total Activities' },
          { icon: 'user', tone: 'b', value: count('User Activities'), label: 'User Registrations' },
          {
            icon: 'shk',
            tone: 'v',
            value: count('Doctor Verification'),
            label: 'Doctor Verification',
          },
          { icon: 'ban', tone: 'r', value: statusChanges, label: 'Account Status Changes' },
        ]}
      />
      <section className="d-filters">
        <SearchField label="Search activities or people" value={query} onChange={setQuery} />
        <SelectField
          label="Activity category"
          value={category}
          options={[ALL, ...AUDIT_CATEGORIES]}
          onChange={setCategory}
        />
        <DateField
          label="From"
          value={range.from}
          max={range.to || todayKey()}
          onChange={(from) => setRange({ ...range, from })}
        />
        <DateField
          label="To"
          value={range.to}
          min={range.from}
          max={todayKey()}
          onChange={(to) => setRange({ ...range, to })}
        />
        <SelectField
          label="Sort by"
          value={sort}
          options={[
            { value: 'newest', label: 'Newest first' },
            { value: 'oldest', label: 'Oldest first' },
          ]}
          onChange={setSort}
        />
        <button type="button" className="d-plain a-tool" onClick={exportLog}>
          <Icon name="dl" /> Export CSV
        </button>
      </section>
      <DataTable
        key={[category, range.from, range.to, term, sort].join('|')}
        noun="activities"
        columns={columns}
        rows={shown}
        empty="No activities match these filters."
        onClearFilters={() => {
          setQuery('');
          setCategory(ALL);
          setRange({ from: '', to: '' });
        }}
        actions={(entry) => {
          const about = userById(entry.userId) ?? userById(entry.actorId);
          return about ? (
            <button
              type="button"
              className="d-plain"
              aria-label={`View ${about.name}`}
              onClick={() => openModal({ kind: 'user', id: about.id })}
            >
              <Icon name="eye" /> View User
            </button>
          ) : null;
        }}
      />
      <p className="d-note a-gap">
        <Icon name="lock" /> The log holds who did what and when. It never holds the title or
        content of a medical record.
      </p>
    </>
  );
}
