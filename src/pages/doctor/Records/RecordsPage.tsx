import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ActionMenu, type MenuItem } from '../../../components/doctor/ui/ActionMenu';
import { PatientAvatar } from '../../../components/doctor/ui/Avatars';
import {
  Banner,
  BannerIcon,
  EmptyState,
  PatientStatusTag,
} from '../../../components/doctor/ui/Bits';
import { Pagination, paginate } from '../../../components/doctor/ui/Pagination';
import { Timeline } from '../../../components/doctor/ui/Timeline';
import { Icon } from '../../../components/patient/icons/Icon';
import type { IconName } from '../../../components/patient/icons/iconNames';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import { useDoctor } from '../../../context/DoctorStore';
import { DOCTOR_ROUTES } from '../../../routes/paths';
import type { DoctorPatient, PatientRecord, RecordCategory } from '../../../types/doctor';
import { dateKeyFromToday } from '../../../utils/dates';
import { downloadPatientRecord } from '../../../utils/downloadText';
import { ageOf, byTime, formatDay, statusOf } from '../../../utils/schedule';

const CATEGORY_LOOK: Record<RecordCategory, { icon: IconName; tone: string; button: string }> = {
  'Medical Report': { icon: 'file', tone: 'g', button: 'View Report' },
  Prescription: { icon: 'pill', tone: 'v', button: 'View Details' },
  'Lab Report': { icon: 'drop', tone: 'b', button: 'View Report' },
  'Medical History': { icon: 'file', tone: 'g', button: 'View Details' },
  'Consultation Notes': { icon: 'pen', tone: 'v', button: 'View Details' },
};
const FILTERS: { label: string; icon: IconName; category?: RecordCategory }[] = [
  { label: 'All Records', icon: 'file' },
  { label: 'Medical Reports', icon: 'flask', category: 'Medical Report' },
  { label: 'Prescriptions', icon: 'pill', category: 'Prescription' },
  { label: 'Lab Reports', icon: 'drop', category: 'Lab Report' },
  { label: 'Medical History', icon: 'hist', category: 'Medical History' },
];
const PERIODS = [
  { label: 'Last 30 Days', value: '30' },
  { label: 'Last 6 Months', value: '183' },
  { label: 'Last 12 Months', value: '365' },
  { label: 'All Time', value: '0' },
];
const PATIENTS_PER_PAGE = 6;

export default function RecordsPage() {
  const [params, setParams] = useSearchParams();
  const { patients, records, patientById } = useDoctor();
  const [filter, setFilter] = useState(FILTERS[0]);
  const [period, setPeriod] = useState('183');
  const [query, setQuery] = useState('');
  const requested = params.get('patient') ?? '';
  const selected = patientById(requested) ?? patients[0];

  const term = query.trim().toLowerCase();
  const matching = patients.filter((patient) =>
    `${patient.name} ${patient.pid}`.toLowerCase().includes(term),
  );
  const pageOf = (id: string) =>
    Math.floor(
      Math.max(
        0,
        matching.findIndex((item) => item.id === id),
      ) / PATIENTS_PER_PAGE,
    ) + 1;
  const [page, setPage] = useState(() => pageOf(requested));
  const { current, rows } = paginate(matching, page, PATIENTS_PER_PAGE);

  // Opened for another patient (header search): show the page of the list this patient is on.
  const lastRequested = useRef(requested);
  useEffect(() => {
    if (lastRequested.current === requested) return;
    lastRequested.current = requested;
    if (!requested || rows.some((patient) => patient.id === requested)) return;
    setQuery('');
    const index = patients.findIndex((patient) => patient.id === requested);
    setPage(Math.floor(Math.max(0, index) / PATIENTS_PER_PAGE) + 1);
  }, [requested, rows, patients]);

  return (
    <>
      <Banner
        heading
        icon={<BannerIcon name="folder" />}
        title="Patient Records"
        text="Access and manage authorized medical records."
      >
        <div className="d-total">
          <Icon name="file" />
          <span>
            Authorized Records
            <small>(You can view)</small>
            <b>{records.length}</b>
          </span>
        </div>
      </Banner>

      <div className="d-record-bar">
        <div className="d-tabs small" role="group" aria-label="Record type">
          {FILTERS.map((item) => (
            <button
              key={item.label}
              type="button"
              aria-pressed={item === filter}
              className={item === filter ? 'on' : undefined}
              onClick={() => setFilter(item)}
            >
              <Icon name={item.icon} /> {item.label}
            </button>
          ))}
        </div>
        <div className="d-field d-select">
          <Icon name="cal" />
          <Dropdown ariaLabel="Period" value={period} options={PERIODS} onChange={setPeriod} />
        </div>
      </div>

      <section className="d-records-grid">
        <div className="card d-people">
          <label className="d-field">
            <Icon name="search" />
            <input
              aria-label="Search patients"
              placeholder="Search patients..."
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
          </label>
          <div className="d-people-list">
            {rows.map((patient) => (
              <button
                key={patient.id}
                type="button"
                className={patient === selected ? 'on' : undefined}
                aria-pressed={patient === selected}
                onClick={() =>
                  setParams({ patient: patient.id }, { replace: true, preventScrollReset: true })
                }
              >
                <PatientAvatar patient={patient} size={52} />
                <span>
                  <b>{patient.name}</b>
                  <small>PID: {patient.pid}</small>
                </span>
                <Icon name="chv" />
              </button>
            ))}
            {!rows.length && <p className="empty">No patients found.</p>}
          </div>
          <Pagination
            compact
            page={current}
            pageSize={PATIENTS_PER_PAGE}
            total={matching.length}
            noun="patients"
            onChange={setPage}
          />
        </div>
        {selected && (
          <>
            <RecordList
              key={`${selected.id} ${filter.label} ${period}`}
              patient={selected}
              category={filter.category}
              since={period === '0' ? '' : dateKeyFromToday(-Number(period))}
            />
            <Summary key={selected.id} patient={selected} />
          </>
        )}
      </section>
    </>
  );
}

const RECORDS_PER_PAGE = 5;

interface RecordListProps {
  patient: DoctorPatient;
  category?: RecordCategory;
  since: string;
}

function RecordList({ patient, category, since }: RecordListProps) {
  const navigate = useNavigate();
  const { records, visits, shares, typing, askAboutRecord, removeShare, openModal, notify } =
    useDoctor();
  const [tab, setTab] = useState<'records' | 'history' | 'shared'>('records');
  const [page, setPage] = useState(1);
  const own = records
    .filter((record) => record.patientId === patient.id && record.date >= since)
    .sort((a, b) => b.date.localeCompare(a.date));
  const matching = own.filter((record) => !category || record.category === category);
  const { current, rows } = paginate(matching, page, RECORDS_PER_PAGE);
  const sharedWith = shares.filter((share) => share.patientId === patient.id);
  const history = visits
    .filter((visit) => visit.patientId === patient.id && statusOf(visit) === 'Completed')
    .sort((a, b) => byTime(b, a));

  const menuFor = (record: PatientRecord): MenuItem[] => [
    {
      label: 'View details',
      icon: 'eye',
      onSelect: () => openModal({ kind: 'record', id: record.id }),
    },
    {
      label: 'Download',
      icon: 'dl',
      onSelect: () => {
        downloadPatientRecord(record, patient);
        notify('Record downloaded.');
      },
    },
    {
      label: 'Summarize with AI',
      icon: 'spark',
      onSelect: () => {
        if (typing) {
          notify('The assistant is still writing. Try again in a moment.');
          return;
        }
        navigate(DOCTOR_ROUTES.assistant);
        askAboutRecord(record.id);
      },
    },
    {
      label: 'Share access',
      icon: 'share',
      onSelect: () => openModal({ kind: 'share', patientId: patient.id }),
    },
  ];

  return (
    <div className="card d-record-card">
      <div className="d-panel-person">
        <PatientAvatar patient={patient} size={96} />
        <div>
          <h2>
            {patient.name} <PatientStatusTag status={patient.status} />
          </h2>
          <p>
            PID: {patient.pid} • {ageOf(patient.dateOfBirth)} Years • {patient.gender}
          </p>
          <p>
            <Icon name="pin" /> {patient.city}
          </p>
        </div>
      </div>
      <div className="d-tabs small" role="tablist" aria-label="Patient records">
        {(
          [
            ['records', 'Records', 'folder'],
            ['history', 'Medical History', 'pulse'],
            ['shared', 'Shared With', 'users'],
          ] as const
        ).map(([id, label, icon]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'on' : undefined}
            onClick={() => setTab(id)}
          >
            <Icon name={icon} /> {label}
          </button>
        ))}
      </div>

      {tab === 'records' && (
        <>
          {rows.map((record) => {
            const look = CATEGORY_LOOK[record.category] ?? CATEGORY_LOOK['Medical Report'];
            return (
              <div className="d-record" key={record.id}>
                <span className={`ic ${look.tone}`}>
                  <Icon name={look.icon} />
                </span>
                <div>
                  <b>{record.category}</b>
                  <small>{record.title}</small>
                </div>
                <div className="d-record-meta">
                  <span>
                    <Icon name="cal" /> {formatDay(record.date)}
                  </span>
                  <span>
                    <Icon name="save" /> {record.sizeMb} MB
                  </span>
                </div>
                <button
                  type="button"
                  className="d-view"
                  onClick={() => openModal({ kind: 'record', id: record.id })}
                >
                  <Icon name="eye" /> {look.button}
                </button>
                <ActionMenu label={`More actions for ${record.title}`} items={menuFor(record)} />
              </div>
            );
          })}
          {!rows.length && <EmptyState text="No records of this type in the chosen period." />}
          <Pagination
            page={current}
            pageSize={RECORDS_PER_PAGE}
            total={matching.length}
            noun="records"
            onChange={setPage}
          />
        </>
      )}
      {tab === 'history' && (
        <div className="d-block">
          <h3>Diagnosed conditions</h3>
          {patient.conditions.map((item) => (
            <p key={item}>
              <Icon name="heart" /> {item}
            </p>
          ))}
          {!patient.conditions.length && <p>None recorded.</p>}
          <h3>Past visits</h3>
          {history.map((visit) => (
            <p key={visit.id}>
              <Icon name="steth" /> {formatDay(visit.date)} – {visit.type}
            </p>
          ))}
          {!history.length && (
            <p>
              {patient.lastVisit
                ? `Last visit on ${formatDay(patient.lastVisit)}`
                : 'No visits recorded yet.'}
            </p>
          )}
        </div>
      )}
      {tab === 'shared' && (
        <div className="d-block">
          <div className="d-head">
            <div>
              <h3>Doctors with access</h3>
            </div>
            <button
              type="button"
              className="va"
              onClick={() => openModal({ kind: 'share', patientId: patient.id })}
            >
              <Icon name="plus" /> Share
            </button>
          </div>
          {sharedWith.map((share) => (
            <div className="d-share" key={share.id}>
              <span className="ic">
                <Icon name="steth" />
              </span>
              <div>
                <b>{share.doctorName}</b>
                <small>
                  {share.specialty} • {share.permission} • since {formatDay(share.sharedOn)}
                </small>
              </div>
              <button
                type="button"
                className="d-no"
                onClick={() =>
                  openModal({
                    kind: 'confirm',
                    title: 'Remove access?',
                    message: `${share.doctorName} will no longer be able to open the records of ${patient.name}.`,
                    confirmLabel: 'Remove access',
                    danger: true,
                    onConfirm: () => {
                      removeShare(share.id);
                      notify(`Access of ${share.doctorName} was removed.`);
                    },
                  })
                }
              >
                Remove
              </button>
            </div>
          ))}
          {!sharedWith.length && <p>Only you can open these records.</p>}
        </div>
      )}
    </div>
  );
}

function Summary({ patient }: { patient: DoctorPatient }) {
  const { records, preferences, notify } = useDoctor();
  const [state, setState] = useState<'saved' | 'working' | 'ready'>('saved');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const latest = records
    .filter((record) => record.patientId === patient.id)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);
  const summarize = () => {
    if (!preferences.assistantUsesRecords) {
      notify('Allow the assistant to use record metadata in Account Settings first.');
      return;
    }
    setState('working');
    timer.current = window.setTimeout(() => setState('ready'), 1100);
  };

  return (
    <aside className="card d-summary-card">
      <div className="d-block">
        <div className="d-head">
          <span className="ic g">
            <Icon name="spark" />
          </span>
          <div>
            <h3>Patient Medical Summary</h3>
          </div>
          <button
            type="button"
            className="va"
            disabled={state === 'working' || !latest.length}
            onClick={summarize}
          >
            <Icon name="spark" /> Summarize with AI
          </button>
        </div>
        <div aria-live="polite">
          {state === 'working' ? (
            <p className="d-summary">Reading the latest records...</p>
          ) : (
            <p className="d-summary">{patient.summary}</p>
          )}
          {state === 'ready' && (
            <>
              <ul className="d-points">
                {latest.map((record) => (
                  <li key={record.id}>
                    <b>{record.title}</b> ({formatDay(record.date)}): {record.findings[0]}
                  </li>
                ))}
              </ul>
              <p className="booking-hint">Demo summary, put together from the records on file.</p>
            </>
          )}
        </div>
      </div>
      <div className="d-block">
        <div className="d-head">
          <span className="ic g">
            <Icon name="heart" />
          </span>
          <div>
            <h3>Medical Conditions</h3>
          </div>
        </div>
        <div className="d-chips">
          {patient.conditions.map((item) => (
            <span key={item}>{item}</span>
          ))}
          {!patient.conditions.length && 'None recorded'}
        </div>
      </div>
      <div className="d-block">
        <Timeline patientId={patient.id} icon="pulse" />
      </div>
    </aside>
  );
}
