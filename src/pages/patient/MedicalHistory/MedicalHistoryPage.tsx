import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../../components/patient/icons/Icon';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import { useApp } from '../../../context/AppStore';
import { images } from '../../../assets';
import { PATIENT_ROUTES } from '../../../routes/paths';
import type { IconName } from '../../../components/patient/icons/iconNames';
import type { HistoryEntry, HistoryKind } from '../../../types/clinic';
import { MEDICAL_HISTORY, isPastAppointment, isShareActive } from '../../../utils/careStatus';
import { fromDateKey } from '../../../utils/dates';
import './MedicalHistoryPage.css';

const GROUPS: { kind: HistoryKind; title: string; icon: IconName }[] = [
  { kind: 'diagnosis', title: 'Diagnoses', icon: 'steth' },
  { kind: 'allergy', title: 'Allergies', icon: 'warn' },
  { kind: 'current-medication', title: 'Current Medications', icon: 'pill' },
  { kind: 'past-medication', title: 'Past Medications', icon: 'clock' },
];

export default function MedicalHistoryPage() {
  const { records, history, appointments, doctors, shares, openModal, removeHistoryEntry, notify } =
    useApp();
  const navigate = useNavigate();
  const [selectedType, setType] = useState('All records');
  const categories = [...new Set(records.map((record) => record.category))];
  // Falls back to everything when the last record of the chosen category is deleted.
  const type = categories.includes(selectedType) ? selectedType : 'All records';
  const timeline = useMemo(
    () =>
      records
        .filter((record) => type === 'All records' || record.category === type)
        .map((record) => ({ record, dateKey: record.recordDate }))
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
    [records, type],
  );
  const pastConsultations = appointments.filter(isPastAppointment);
  const sharedWith = shares
    .filter((share) => isShareActive(share) && share.recordIds.includes(MEDICAL_HISTORY))
    .map((share) => share.doctorName);
  const entriesOf = (kind: HistoryKind) => history.filter((entry) => entry.kind === kind);
  const askDelete = (entry: HistoryEntry) =>
    openModal({
      kind: 'confirm',
      title: 'Delete this entry?',
      message: `"${entry.title}" will be removed from your medical history.`,
      confirmLabel: 'Delete entry',
      danger: true,
      onConfirm: () => {
        removeHistoryEntry(entry.id);
        notify('Entry deleted.');
      },
    });

  return (
    <>
      <section className="stats">
        {[
          {
            title: 'Diagnoses',
            count: entriesOf('diagnosis').length,
            icon: 'steth' as const,
          },
          {
            title: 'Allergies',
            count: entriesOf('allergy').length,
            icon: 'heart' as const,
          },
          {
            title: 'Medications',
            count: entriesOf('current-medication').length + entriesOf('past-medication').length,
            icon: 'pill' as const,
          },
          {
            title: 'Past consultations',
            count: pastConsultations.length,
            icon: 'cal' as const,
          },
        ].map((item) => (
          <div className="card stat" key={item.title}>
            <div className="ic">
              <Icon name={item.icon} />
            </div>
            <div>
              <small>{item.title}</small>
              <div className="n">
                <b>{item.count}</b>
              </div>
            </div>
          </div>
        ))}
      </section>
      <section className="g3">
        <div className="card tl">
          <div className="h">
            <Icon name="clock" />
            <h3>Medical Timeline</h3>
            <div className="va">
              Filter
              <Dropdown
                className="dropdown-compact"
                ariaLabel="Filter medical history"
                value={type}
                options={[
                  { label: 'All records', value: 'All records' },
                  ...categories.map((category) => ({ label: category, value: category })),
                ]}
                onChange={setType}
              />
            </div>
          </div>
          <div className="tlw">
            {timeline.map(({ record, dateKey }) => (
              <div className="ti" key={record.id}>
                <i />
                <div className="dd">
                  <b>{fromDateKey(dateKey).getDate()}</b>
                  {fromDateKey(dateKey).toLocaleDateString(undefined, { month: 'short' })}
                  <br />
                  {fromDateKey(dateKey).getFullYear()}
                </div>
                <div className="tc">
                  <div>
                    <span className="tgx">{record.category}</span>
                    <b>{record.title}</b>
                    <small>
                      <Icon name="bld" />
                      {record.provider} · {record.status}
                    </small>
                  </div>
                  <button
                    className="vb history-view action-button"
                    onClick={() => openModal({ kind: 'record', id: record.id })}
                  >
                    View Details <Icon name="arr" style={{ width: '14px', height: '14px' }} />
                  </button>
                </div>
              </div>
            ))}
            {!timeline.length && (
              <p className="empty">No medical records are available in the timeline.</p>
            )}
          </div>
        </div>
        <div className="history-side">
          <div className="card sc">
            <div className="h">
              <Icon name="share" />
              <h3>Sharing</h3>
              <button
                type="button"
                className="va"
                aria-label="Share your medical history"
                disabled={!history.length}
                onClick={() => openModal({ kind: 'share', selected: [MEDICAL_HISTORY] })}
              >
                <Icon name="share" /> Share
              </button>
            </div>
            <p className="history-shared">
              {sharedWith.length
                ? `${sharedWith.join(', ')} can see the diagnoses, allergies and medications below.`
                : 'No doctor can see the diagnoses, allergies and medications below until you share them.'}
              {sharedWith.length > 0 && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => navigate(PATIENT_ROUTES.shared)}
                >
                  Manage access
                </button>
              )}
            </p>
          </div>
          {GROUPS.map((group) => (
            <div className="card sc" key={group.kind}>
              <div className="h">
                <Icon name={group.icon} />
                <h3>{group.title}</h3>
                <button
                  type="button"
                  className="va"
                  aria-label={`Add to ${group.title}`}
                  onClick={() => openModal({ kind: 'history', entry: group.kind })}
                >
                  <Icon name="plus" /> Add
                </button>
              </div>
              <ul className="history-list">
                {entriesOf(group.kind).map((entry) => (
                  <li key={entry.id}>
                    <div>
                      <b>{entry.title}</b>
                      {entry.detail && <small>{entry.detail}</small>}
                      {entry.verifiedBy ? (
                        <span className="history-source verified">
                          <Icon name="seal" /> Verified by{' '}
                          {doctors.find((doctor) => doctor.id === entry.verifiedBy)?.name ??
                            'a doctor'}
                        </span>
                      ) : (
                        <span className="history-source">
                          <Icon name="user" /> Entered by you, not verified
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="icon-action"
                      aria-label={`Edit ${entry.title}`}
                      onClick={() =>
                        openModal({ kind: 'history', entry: group.kind, id: entry.id })
                      }
                    >
                      <Icon name="pen" />
                    </button>
                    <button
                      type="button"
                      className="icon-action danger-text"
                      aria-label={`Delete ${entry.title}`}
                      onClick={() => askDelete(entry)}
                    >
                      <Icon name="trash" />
                    </button>
                  </li>
                ))}
              </ul>
              {!entriesOf(group.kind).length && <p className="empty">Nothing added yet.</p>}
            </div>
          ))}
        </div>
      </section>
      <section className="ai">
        <img src={images.robotFull} alt="" style={{ width: '100px', marginBottom: '-4px' }} />
        <div className="t">
          <b>AI Medical Assistant</b>
          <p>The AI service is not configured; no clinical interpretations are generated.</p>
        </div>
        <button onClick={() => navigate(PATIENT_ROUTES.assistant)}>
          Open Assistant <Icon name="arr" style={{ width: '15px', height: '15px' }} />
        </button>
      </section>
    </>
  );
}
