import { useDoctor } from '../../../context/DoctorStore';
import type { HistoryKind } from '../../../types/clinic';
import { showMoment } from '../../../utils/dates';
import type { IconName } from '../../patient/icons/iconNames';
import { Icon } from '../../patient/icons/Icon';

const GROUPS: { kind: HistoryKind; title: string; icon: IconName }[] = [
  { kind: 'allergy', title: 'Allergies', icon: 'warn' },
  { kind: 'diagnosis', title: 'Diagnoses', icon: 'steth' },
  { kind: 'current-medication', title: 'Current medications', icon: 'pill' },
  { kind: 'past-medication', title: 'Past medications', icon: 'clock' },
];

/** The medical history a patient keeps, while they share it with this doctor. Read only. */
export function SharedHistory({ patientId }: { patientId: string }) {
  const entries = useDoctor().histories.get(patientId);
  return (
    <div className="d-block">
      <h3>Medical history from the patient</h3>
      {!entries && (
        <p>Not shared with you. You can ask for it with a record request (Medical History).</p>
      )}
      {entries?.length === 0 && <p>The patient has not entered anything yet.</p>}
      {entries &&
        GROUPS.map(({ kind, title, icon }) => {
          const list = entries.filter((entry) => entry.kind === kind);
          return (
            entries.length > 0 && (
              <div className="d-history" key={kind}>
                <h4>
                  <Icon name={icon} /> {title}
                </h4>
                {list.map((entry) => (
                  <div key={entry.id}>
                    <b>{entry.title}</b>
                    {entry.detail && <span>{entry.detail}</span>}
                    <small>
                      {entry.verifiedBy
                        ? `Verified by ${entry.verifiedByName}`
                        : 'Entered by the patient, not verified'}{' '}
                      • Updated {showMoment(entry.updatedAt)}
                    </small>
                  </div>
                ))}
                {!list.length && <small>None entered by the patient.</small>}
              </div>
            )
          );
        })}
    </div>
  );
}
