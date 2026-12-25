import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../../components/patient/icons/Icon';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import { MEDICAL_HISTORY as history } from '../../../data/mockData';
import { useApp } from '../../../context/AppStore';
import { images } from '../../../assets';
import { PATIENT_ROUTES } from '../../../routes/paths';
import { isPastAppointment } from '../../../utils/careStatus';
import { fromDateKey, recordDateKey } from '../../../utils/dates';

export default function MedicalHistoryPage() {
  const { records, appointments, openModal } = useApp();
  const navigate = useNavigate();
  const [selectedType, setType] = useState('All records');
  const categories = [...new Set(records.map((record) => record.category))];
  // Falls back to everything when the last record of the chosen category is deleted.
  const type = categories.includes(selectedType) ? selectedType : 'All records';
  const timeline = useMemo(
    () =>
      records
        .filter((record) => type === 'All records' || record.category === type)
        .map((record) => ({ record, dateKey: recordDateKey(record.date) }))
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
    [records, type],
  );
  const pastConsultations = appointments.filter(isPastAppointment);

  return (
    <>
      <section className="stats">
        {[
          { title: 'Diagnoses', count: history.diagnoses.length, icon: 'steth' as const },
          { title: 'Allergies', count: history.allergies.length, icon: 'heart' as const },
          {
            title: 'Medications',
            count: history.currentMedications.length + history.pastMedications.length,
            icon: 'pill' as const,
          },
          { title: 'Past consultations', count: pastConsultations.length, icon: 'cal' as const },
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
                {dateKey ? (
                  <div className="dd">
                    <b>{fromDateKey(dateKey).getDate()}</b>
                    {fromDateKey(dateKey).toLocaleDateString(undefined, { month: 'short' })}
                    <br />
                    {fromDateKey(dateKey).getFullYear()}
                  </div>
                ) : (
                  <div className="dd">{record.date}</div>
                )}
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
          {[
            {
              title: 'Diagnoses',
              icon: 'steth',
              items: history.diagnoses.map((d) => ({
                key: d.id,
                label: `${d.title} · ${d.detail}`,
              })),
            },
            {
              title: 'Allergies',
              icon: 'heart',
              warn: true,
              items: history.allergies.map((a) => ({ key: a, label: a })),
            },
            {
              title: 'Current Medications',
              icon: 'pill',
              items: history.currentMedications.map((m) => ({
                key: m.id,
                label: `${m.name} · ${m.detail}`,
              })),
            },
            {
              title: 'Past Medications',
              icon: 'clock',
              items: history.pastMedications.map((m) => ({
                key: m.id,
                label: `${m.name} (${m.detail})`,
              })),
            },
            {
              title: 'Medical Conditions',
              icon: 'heart',
              items: history.conditions.map((c) => ({ key: c, label: c })),
            },
          ].map((group) => (
            <div className="card sc" key={group.title}>
              <div className="h">
                <Icon name={group.icon as 'heart'} />
                <h3>{group.title}</h3>
              </div>
              <div className="chips">
                {group.items.map((item) => (
                  <span className={group.warn ? 'chip or' : 'chip'} key={item.key}>
                    {group.warn && <Icon name="warn" />}
                    {item.label}
                  </span>
                ))}
              </div>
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
