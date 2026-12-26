import { useMemo, useState, type DragEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileBadge } from '../../../components/patient/ui/FileBadge';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import type { IconName } from '../../../components/patient/icons/iconNames';
import { Icon } from '../../../components/patient/icons/Icon';
import { useApp } from '../../../context/AppStore';
import { CATEGORIES, STATUS_CLASS } from '../../../data/mockData';
import type { MedicalRecord, RecordStatus } from '../../../types/clinic';
import { images } from '../../../assets';
import { PATIENT_ROUTES } from '../../../routes/paths';
import { showDay, showMoment } from '../../../utils/dates';
import { downloadRecord } from '../../../utils/downloadRecord';

const STATUS_ICON: Record<RecordStatus, IconName> = {
  Processed: 'okc',
  Processing: 'clock',
  Failed: 'x',
  'Not Processed': 'info',
};

export default function MedicalRecordsPage() {
  const { records, filter, setFilter, openModal, removeRecord, notify } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sort, setSort] = useState('newest');
  const [dragging, setDragging] = useState(false);
  const reversedDates = Boolean(fromDate && toDate && fromDate > toDate);
  const searched = useMemo(() => {
    const term = query.trim().toLowerCase();
    return records
      .filter((record) => filter === 'All Records' || record.category === filter)
      .filter((record) => {
        const searchable =
          `${record.title} ${record.provider} ${record.category} ${showDay(record.recordDate)} ${record.description} ${record.summary}`.toLowerCase();
        const dateKey = record.recordDate;
        return (
          (!term || searchable.includes(term)) &&
          (!fromDate || (dateKey && dateKey >= fromDate)) &&
          (!toDate || (dateKey && dateKey <= toDate))
        );
      })
      .sort((a, b) => {
        const diff = b.recordDate.localeCompare(a.recordDate);
        return sort === 'oldest' ? -diff : diff;
      });
  }, [records, filter, query, fromDate, toDate, sort]);

  const download = async (record: MedicalRecord) => {
    if (!(await downloadRecord(record))) {
      notify('The uploaded file is no longer available in this browser. Please upload it again.');
    }
  };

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
            title: 'Blood Tests',
            count: records.filter((record) => record.category === 'Blood Tests').length,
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
                placeholder="Search title, hospital, or date"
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
                setSort('newest');
                setFilter('All Records');
              }}
            >
              Clear filters
            </button>
            {reversedDates && (
              <p className="form-error" role="alert">
                The "From" date is after the "To" date.
              </p>
            )}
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
                  {record.provider} • Uploaded {showMoment(record.uploadedAt)}
                </small>
              </div>
              <span className={`pill ${STATUS_CLASS[record.status]}`}>
                <Icon name={STATUS_ICON[record.status]} />
                {record.status}
              </span>
              <span className="dt" title="Record date">
                <Icon name="cal" />
                {showDay(record.recordDate)}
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
                  onClick={() => void download(record)}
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
          {searched.length === 0 && !reversedDates && (
            <p className="empty">
              {records.length
                ? 'No records match these filters.'
                : 'You have no medical records yet. Upload one to get started.'}
            </p>
          )}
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
              <button
                className="tile"
                onClick={() => navigate(`${PATIENT_ROUTES.appointments}?booking=1`)}
              >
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
        <Link to={PATIENT_ROUTES.settings}>
          Data settings <Icon name="arr" style={{ width: '15px', height: '15px' }} />
        </Link>
      </section>
    </>
  );
}
