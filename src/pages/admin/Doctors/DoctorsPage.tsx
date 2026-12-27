import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AccountTag,
  ApplicationTag,
  SearchField,
  SelectField,
  StatGrid,
  Tabs,
  UserCell,
} from '../../../components/admin/ui/Bits';
import { DataTable, type Column } from '../../../components/admin/ui/DataTable';
import { ActionMenu, type MenuItem } from '../../../components/doctor/ui/ActionMenu';
import { Icon } from '../../../components/patient/icons/Icon';
import { VerificationBadge } from '../../../components/patient/ui/VerificationBadge';
import { missingDocuments, requiredDocuments } from '../../../config/doctorDocuments';
import { useAdmin } from '../../../context/AdminStore';
import { useAdminActions } from '../../../hooks/useAdminActions';
import { reopenApplication } from '../../../services/clinic/admin';
import { applicationStatusOf } from '../../../services/clinic/adminView';
import type { AdminDoctor } from '../../../types/admin';
import { dayOf } from '../../../utils/analytics';
import { formatDay } from '../../../utils/schedule';

const ANY_SPECIALTY = 'All Specializations';
const ANY_VERIFICATION = 'Any Verification';
const ANY_ACCOUNT = 'Any Account Status';
const TABS = ['all', 'pending', 'reviewed'] as const;
type Tab = (typeof TABS)[number];

const person: Column<AdminDoctor> = {
  label: 'Doctor',
  render: (doctor) => <UserCell user={doctor} />,
};
const specialty: Column<AdminDoctor> = {
  label: 'Specialization',
  render: (doctor) => doctor.specialty,
};
const hospital: Column<AdminDoctor> = {
  label: 'Hospital / Clinic',
  render: (doctor) => doctor.hospital,
};
const experience: Column<AdminDoctor> = {
  label: 'Experience',
  render: (doctor) => `${doctor.experience} years`,
};
const day = (iso: string) => <span className="a-nowrap">{formatDay(dayOf(iso))}</span>;

const COLUMNS: Record<Tab, Column<AdminDoctor>[]> = {
  all: [
    person,
    specialty,
    hospital,
    experience,
    {
      label: 'Verification',
      render: (doctor) => <VerificationBadge status={doctor.verification} />,
    },
    { label: 'Account', render: (doctor) => <AccountTag status={doctor.status} /> },
    { label: 'Registered', render: (doctor) => day(doctor.registeredAt) },
  ],
  pending: [
    person,
    {
      label: 'Specialization',
      render: (doctor) => (
        <>
          {doctor.specialty}
          <small className="a-line">{doctor.qualifications}</small>
        </>
      ),
    },
    experience,
    hospital,
    { label: 'Submitted', render: (doctor) => day(doctor.application.submittedAt) },
    {
      label: 'Documents',
      render: ({ specialty: title, application }) => {
        const needed = requiredDocuments(title).length;
        const missing = missingDocuments(title, application).length;
        return (
          <span className={missing ? 'a-docs-count missing' : 'a-docs-count'}>
            <Icon name={missing ? 'warn' : 'file'} />
            {needed - missing} of {needed}
          </span>
        );
      },
    },
    {
      label: 'Status',
      render: (doctor) => <ApplicationTag status={applicationStatusOf(doctor)} />,
    },
  ],
  reviewed: [
    person,
    specialty,
    {
      label: 'Decision',
      render: (doctor) => <ApplicationTag status={applicationStatusOf(doctor)} />,
    },
    { label: 'Review Date', render: (doctor) => day(doctor.application.reviewedAt) },
    {
      label: 'Rejection Reason',
      render: (doctor) => <span className="a-reason">{doctor.application.reason || '-'}</span>,
    },
    { label: 'Account', render: (doctor) => <AccountTag status={doctor.status} /> },
  ],
};

export default function DoctorsPage() {
  const { doctors, openModal, notify } = useAdmin();
  const { menuFor } = useAdminActions();
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((item) => item === params.get('tab')) ?? 'all';
  const [query, setQuery] = useState('');
  const [field, setField] = useState(ANY_SPECIALTY);
  const [verification, setVerification] = useState(ANY_VERIFICATION);
  const [account, setAccount] = useState(ANY_ACCOUNT);
  const [sort, setSort] = useState('newest');

  const pending = doctors.filter((doctor) => doctor.verification === 'Pending');
  const verified = doctors.filter((doctor) => doctor.verification === 'Verified');
  const rejected = doctors.filter((doctor) => doctor.verification === 'Rejected');
  const inTab = tab === 'all' ? doctors : tab === 'pending' ? pending : [...verified, ...rejected];
  const dateOf = (doctor: AdminDoctor) =>
    tab === 'reviewed' ? doctor.application.reviewedAt : doctor.registeredAt;
  const term = query.trim().toLowerCase();
  const usesVerification = tab !== 'pending';
  const shown = inTab
    .filter(
      (doctor) =>
        (field === ANY_SPECIALTY || doctor.specialty === field) &&
        (!usesVerification ||
          verification === ANY_VERIFICATION ||
          doctor.verification === verification) &&
        (account === ANY_ACCOUNT || doctor.status === account) &&
        `${doctor.name} ${doctor.email} ${doctor.hospital} ${doctor.licenseNumber}`
          .toLowerCase()
          .includes(term),
    )
    .sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name)
        : (sort === 'newest' ? -1 : 1) * dateOf(a).localeCompare(dateOf(b)),
    );
  const clearFilters = () => {
    setQuery('');
    setField(ANY_SPECIALTY);
    setVerification(ANY_VERIFICATION);
    setAccount(ANY_ACCOUNT);
  };
  const setTab = (next: Tab) => {
    clearFilters();
    setParams(next === 'all' ? {} : { tab: next }, { replace: true, preventScrollReset: true });
  };

  const extra = (doctor: AdminDoctor): MenuItem[] => {
    const review = () => openModal({ kind: 'review', id: doctor.id });
    if (doctor.verification === 'Pending') {
      return [{ label: 'Review application', icon: 'clip', onSelect: review }];
    }
    return [
      { label: 'View credentials', icon: 'clip', onSelect: review },
      ...(doctor.verification === 'Rejected'
        ? [
            {
              label: 'Review again',
              icon: 'hist' as const,
              onSelect: () => {
                const problem = reopenApplication(doctor.id);
                notify(problem ?? 'The application is under review again.');
                if (!problem) review();
              },
            },
          ]
        : []),
    ];
  };

  return (
    <>
      <StatGrid
        stats={[
          { icon: 'steth', tone: 'b', value: doctors.length, label: 'Total Doctors' },
          {
            icon: 'clock',
            tone: 'o',
            value: pending.length,
            label: 'Pending Verification',
            onClick: () => setTab('pending'),
          },
          { icon: 'shk', tone: 'g', value: verified.length, label: 'Verified Doctors' },
          { icon: 'ban', tone: 'r', value: rejected.length, label: 'Rejected Applications' },
        ]}
      />
      <Tabs<Tab>
        label="Doctors"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'all', label: 'All Doctors', icon: 'steth', count: doctors.length },
          { value: 'pending', label: 'Pending Verification', icon: 'clock', count: pending.length },
          {
            value: 'reviewed',
            label: 'Verified / Rejected',
            icon: 'shk',
            count: verified.length + rejected.length,
          },
        ]}
      />
      <section className="d-filters">
        <SearchField
          label="Search by name, email, hospital or license"
          value={query}
          onChange={setQuery}
        />
        <SelectField
          label="Specialization"
          value={field}
          options={[ANY_SPECIALTY, ...new Set(doctors.map((doctor) => doctor.specialty).sort())]}
          onChange={setField}
        />
        {usesVerification && (
          <SelectField
            label="Verification status"
            value={verification}
            options={[
              ANY_VERIFICATION,
              'Verified',
              ...(tab === 'all' ? ['Pending'] : []),
              'Rejected',
            ]}
            onChange={setVerification}
          />
        )}
        {tab === 'all' && (
          <SelectField
            label="Account status"
            value={account}
            options={[ANY_ACCOUNT, 'Active', 'Inactive', 'Suspended']}
            onChange={setAccount}
          />
        )}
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
      <DataTable
        key={[tab, field, verification, account, term, sort].join('|')}
        noun={tab === 'pending' ? 'applications' : 'doctors'}
        columns={COLUMNS[tab]}
        rows={shown}
        empty={
          tab === 'pending' && !pending.length
            ? 'No applications are waiting for verification.'
            : 'No doctors match these filters.'
        }
        onClearFilters={inTab.length ? clearFilters : undefined}
        actions={(doctor) => (
          <>
            {doctor.verification === 'Pending' ? (
              <button
                type="button"
                className="d-yes"
                onClick={() => openModal({ kind: 'review', id: doctor.id })}
              >
                <Icon name="clip" /> Review
              </button>
            ) : (
              <button
                type="button"
                className="d-plain"
                onClick={() => openModal({ kind: 'user', id: doctor.id })}
              >
                <Icon name="eye" /> View
              </button>
            )}
            <ActionMenu
              label={`More actions for ${doctor.name}`}
              items={[...extra(doctor), ...menuFor(doctor)]}
            />
          </>
        )}
      />
    </>
  );
}
