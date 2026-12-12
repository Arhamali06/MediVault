import { useMemo, useState, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileBadge } from '../../../components/patient/ui/FileBadge';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import type { IconName } from '../../../components/patient/icons/iconNames';
import { Icon } from '../../../components/patient/icons/Icon';
import { useApp } from '../../../context/AppStore';
import { CATEGORIES, STATUS_CLASS, type RecordStatus } from '../../../data/mockData';
import { images } from '../../../assets';
import { PATIENT_ROUTES } from '../../../routes/paths';

const STATUS_ICON: Record<RecordStatus, IconName> = {
  Processed: 'okc',
  Processing: 'clock',
  Failed: 'x',
  'Not Processed': 'info',
};

function downloadRecord(record: ReturnType<typeof useApp>['records'][number]) {
  const blob = record.file
    ? record.file
    : new Blob(
        [
          `${record.title}\n${record.provider} - ${record.date}\n\n${record.summary}\n\n${record.findings.join('\n')}`,
        ],
        { type: 'text/plain' },
      );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = record.file?.name ?? `${record.title}.txt`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function MedicalRecordsPage() {
  const { records, filter, setFilter, openModal, removeRecord, notify } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sort, setSort] = useState('newest');
  const [dragging, setDragging] = useState(false);
  const searched = useMemo(() => {
    const term = query.trim().toLowerCase();
    return records
      .filter((record) => filter === 'All Records' || record.category === filter)
      .filter((record) => {
        const searchable =
          `${record.title} ${record.provider} ${record.category} ${record.summary}`.toLowerCase();
        const date = new Date(record.date);
        const dateKey = Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
        return (
          (!term || searchable.includes(term)) &&
          (!fromDate || (dateKey && dateKey >= fromDate)) &&
          (!toDate || (dateKey && dateKey <= toDate))
        );
      })
      .sort((a, b) => {
        const diff = new Date(b.date).getTime() - new Date(a.date).getTime();
        return sort === 'oldest' ? -diff : diff;
      });
  }, [records, filter, query, fromDate, toDate, sort]);

  const requestDelete = (id: string, title: string) =>
    openModal({
      kind: 'confirm',
      title: 'Delete this medical record?',
      message: `"${title}" will be deleted and removed from any active shares.`,
      confirmLabel: 'Delete record',
      danger: true,
      onConfirm: () => {
        removeRecord(id);
        notify('Record deleted.');
      },
    });

  return (
    <>
      <section
        className={dragging ? 'hero up drag' : 'hero up'}
        onDragOver={(event: DragEvent<HTMLElement>) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event: DragEvent<HTMLElement>) => {
          event.preventDefault();
          setDragging(false);
          const files = Array.from(event.dataTransfer.files);
          if (files.length) openModal({ kind: 'upload', files });
        }}
      >
        <img src={images.uploadCloud} alt="" />
        <div>
          <b>Drag and drop files to upload</b>
          <p>Upload medical reports, prescriptions and more. Supported formats: PDF, JPG, PNG.</p>
        </div>
        <button className="btn" type="button" onClick={() => openModal({ kind: 'upload' })}>
          <Icon name="up" />
          Upload Record
        </button>
      </section>
      <section className="stats">
        {[
          { title: 'Total Records', count: records.length, icon: 'file' as const },
          {
            title: 'Lab Reports',
            count: records.filter((record) => ['Blood Tests', 'Reports'].includes(record.category))
              .length,
            icon: 'drop' as const,
          },
          {
            title: 'Prescriptions',
            count: records.filter((record) => record.category === 'Prescriptions').length,
            icon: 'pill' as const,
          },
          {
            title: 'Reports',
            count: records.filter((record) => record.category === 'Reports').length,
            icon: 'cam' as const,
          },
        ].map((stat) => (
          <div className="card stat" key={stat.title}>
            <div className="ic">
              <Icon name={stat.icon} />
            </div>
            <div>
              <small>{stat.title}</small>
              <div className="n">
                <b>{stat.count}</b>
              </div>
            </div>
          </div>
        ))}
      </section>
      <section className="g2">
        <div className="card records-list">
          <div className="record-filters">
            <label>
              <Icon name="search" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search title, hospital, or details"
                aria-label="Search medical records"
              />
            </label>
            <label>
              From
              <input
                type="date"
                value={fromDate}
                onChange={(event) => setFromDate(event.target.value)}
              />
            </label>
            <label>
              To
              <input
                type="date"
                value={toDate}
                onChange={(event) => setToDate(event.target.value)}
              />
            </label>
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setQuery('');
                setFromDate('');
                setToDate('');
                setFilter('All Records');
              }}
            >
              Clear filters
            </button>
          </div>
          <div className="tabs">
            {['All Records', ...CATEGORIES].map((category) => (
              <button
                key={category}
                type="button"
                className={filter === category ? 'tab on' : 'tab'}
                onClick={() => setFilter(category)}
              >
                {category === 'All Records' && (
                  <Icon name="grid" style={{ width: 16, height: 16 }} />
                )}
                {category}
                <em>
                  {category === 'All Records'
                    ? records.length
                    : records.filter((record) => record.category === category).length}
                </em>
              </button>
            ))}
          </div>
          {searched.map((record) => (
            <div className="rr" key={record.id}>
              <FileBadge type={record.fileType} />
              <div>
                <b>{record.title}</b>
                <small>
                  <Icon name="bld" />
                  {record.provider} • {record.date}
                </small>
              </div>
              <span className={`pill ${STATUS_CLASS[record.status]}`}>
                <Icon name={STATUS_ICON[record.status]} />
                {record.status}
              </span>
              <span className="dt">
                <Icon name="cal" />
                {record.date}
              </span>
              <div className="record-actions">
                <button
                  className="vd action-button"
                  type="button"
                  onClick={() => openModal({ kind: 'record', id: record.id })}
                >
                  <Icon name="eye" />
                  View
                </button>
                <button
                  className="icon-action"
                  type="button"
                  aria-label={`Download ${record.title}`}
                  onClick={() => downloadRecord(record)}
                >
                  <Icon name="dl" />
                </button>
                <button
                  className="icon-action"
                  type="button"
                  aria-label={`Share ${record.title}`}
                  onClick={() => openModal({ kind: 'share', recordId: record.id })}
                >
                  <Icon name="share" />
                </button>
                <button
                  className="icon-action danger-text"
                  type="button"
                  aria-label={`Delete ${record.title}`}
                  onClick={() => requestDelete(record.id, record.title)}
                >
                  <Icon name="trash" />
                </button>
              </div>
            </div>
          ))}
          {searched.length === 0 && <p className="empty">No records match these filters.</p>}
        </div>
        <div>
          <div className="card qt">
            <div className="h">
              <Icon name="bolt" style={{ color: 'var(--pri)', width: '22px' }} />
              <h3 style={{ fontSize: '17px' }}>Quick Actions</h3>
              <div className="sort">
                Sort:
                <Dropdown
                  className="dropdown-compact"
                  ariaLabel="Sort records"
                  value={sort}
                  options={[
                    { label: 'Newest first', value: 'newest' },
                    { label: 'Oldest first', value: 'oldest' },
                  ]}
                  onChange={setSort}
                />
              </div>
            </div>
            <div className="tg2">
              <button className="tile" onClick={() => openModal({ kind: 'upload' })}>
                <Icon name="up" />
                Upload Medical Record
              </button>
              <button className="tile" onClick={() => navigate(PATIENT_ROUTES.doctors)}>
                <Icon name="user" />
                Find a Doctor
              </button>
              <button className="tile" onClick={() => navigate(`${PATIENT_ROUTES.appointments}?booking=1`)}>
                <Icon name="cal" />
                Book Appointment
              </button>
              <button className="tile" onClick={() => navigate(PATIENT_ROUTES.assistant)}>
                <Icon name="spark" />
                Ask AI Assistant
              </button>
            </div>
          </div>
          <div className="aic">
            <b>
              <Icon name="spark" style={{ width: '16px', height: '16px' }} />
              AI Medical Assistant
            </b>
            <p>Ask questions about your records. AI analysis is not connected yet.</p>
            <button className="w" onClick={() => navigate(PATIENT_ROUTES.assistant)}>
              Start Chat <Icon name="arr" style={{ width: '15px', height: '15px' }} />
            </button>
            <img src={images.robotFull} alt="" />
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="c">
          <Icon name="shk" />
        </div>
        <div>
          <b>Your records are stored in this browser</b>
          <small>Local browser storage is not secure medical-record storage.</small>
        </div>
        <a href={PATIENT_ROUTES.settings}>
          Data settings <Icon name="arr" style={{ width: '15px', height: '15px' }} />
        </a>
      </section>
    </>
  );
}
