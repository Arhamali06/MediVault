import { useState } from 'react';
import { usePatientTimeline } from '../../../hooks/usePatientTimeline';
import { formatDay } from '../../../utils/schedule';
import { Icon } from '../../patient/icons/Icon';
import type { IconName } from '../../patient/icons/iconNames';

const PREVIEW = 3;

/** "Recent Activity" of one patient. */
export function Timeline({ patientId, icon }: { patientId: string; icon?: IconName }) {
  const items = usePatientTimeline(patientId);
  const [all, setAll] = useState(false);
  return (
    <div className="d-timeline">
      <div className="d-head">
        {icon && <Icon name={icon} />}
        <div>
          <h3>Recent Activity</h3>
        </div>
        {items.length > PREVIEW && (
          <button type="button" className="d-link" onClick={() => setAll(!all)}>
            {all ? 'Show less' : 'View All'} <Icon name="arr" />
          </button>
        )}
      </div>
      {items.length ? (
        <ul>
          {items.slice(0, all ? undefined : PREVIEW).map((item) => (
            <li key={item.id}>
              {formatDay(item.date)} – {item.text}
            </li>
          ))}
        </ul>
      ) : (
        <p className="booking-hint">No activity yet.</p>
      )}
    </div>
  );
}
