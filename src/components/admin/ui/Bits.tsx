import type { CSSProperties, ReactNode } from 'react';
import { patientPhotos } from '../../../assets/doctor';
import { AUDIT_KINDS } from '../../../data/adminOptions';
import type {
  AccountStatus,
  AdminUser,
  ApplicationStatus,
  VisitStatus,
} from '../../../types/admin';
import type { AuditEntry } from '../../../types/clinic';
import { getInitials } from '../../../utils/initials';
import { formatAgo } from '../../../utils/schedule';
import { Sparkline } from '../../doctor/ui/Sparkline';
import { Icon } from '../../patient/icons/Icon';
import type { IconName } from '../../patient/icons/iconNames';
import { CountUp } from '../../patient/ui/CountUp';
import { Dropdown } from '../../patient/ui/Dropdown';

/** Photo or initials of a user. Decorative: the name is always beside it. */
export function UserAvatar({ user, size = 44 }: { user: AdminUser; size?: number }) {
  const image = user.role === 'Doctor' ? user.image : user.photo && patientPhotos[user.photo];
  const style = { width: size, height: size, fontSize: Math.round(size * 0.34) };
  return image ? (
    <img className="d-ava" src={image} alt="" style={style} />
  ) : (
    <span className="d-ava" style={style} aria-hidden="true">
      {getInitials(user.name)}
    </span>
  );
}

/** Avatar, name and one line below it, for tables and lists. */
export function UserCell({ user, text }: { user: AdminUser; text?: string }) {
  return (
    <div className="d-cell-person">
      <UserAvatar user={user} />
      <span>
        <b>{user.name}</b>
        <small>{text ?? user.email}</small>
      </span>
    </div>
  );
}

const ACCOUNT_TONES: Record<AccountStatus, string> = {
  Active: 'ok dot',
  Inactive: 'off',
  Suspended: 'er dot',
};
export const AccountTag = ({ status }: { status: AccountStatus }) => (
  <span className={`d-tag ${ACCOUNT_TONES[status]}`}>{status}</span>
);

export const RoleTag = ({ role }: { role: AdminUser['role'] }) => (
  <span className={`d-tag ${role === 'Doctor' ? 'a-violet' : 'info'}`}>{role}</span>
);

const APPLICATION_TONES: Record<ApplicationStatus, string> = {
  New: 'info dot',
  'Under Review': 'wa dot',
  'Changes Requested': 'a-violet',
  Approved: 'ok',
  Rejected: 'er',
};
export const ApplicationTag = ({ status }: { status: ApplicationStatus }) => (
  <span className={`d-tag ${APPLICATION_TONES[status]}`}>{status}</span>
);

const VISIT_TONES: Record<VisitStatus, string> = {
  Pending: 'wa dot',
  Accepted: 'ok',
  Completed: 'info',
  Rejected: 'er',
  Cancelled: 'er',
  'No-show': 'off',
  Expired: 'off',
};
export const VisitTag = ({ status }: { status: VisitStatus }) => (
  <span className={`d-tag ${VISIT_TONES[status]}`}>{status}</span>
);

export type Tone = 'g' | 'b' | 'o' | 'v' | 'r';

export interface Stat {
  icon: IconName;
  tone: Tone;
  value: number | string;
  label: string;
  /** Small line below the label. */
  hint?: ReactNode;
  trend?: { values: number[]; color: string };
  onClick?: () => void;
}

/** A row of coloured statistic cards. */
export function StatGrid({ stats }: { stats: Stat[] }) {
  return (
    <section className="a-stats" style={{ '--count': stats.length } as CSSProperties}>
      {stats.map((stat) => {
        const content = (
          <>
            <Icon name={stat.icon} />
            <b>{typeof stat.value === 'number' ? <CountUp value={stat.value} /> : stat.value}</b>
            <span>{stat.label}</span>
            {stat.hint && <small>{stat.hint}</small>}
            {stat.trend && <Sparkline {...stat.trend} />}
          </>
        );
        return stat.onClick ? (
          <button
            key={stat.label}
            type="button"
            className={`a-stat ${stat.tone}`}
            onClick={stat.onClick}
          >
            {content}
          </button>
        ) : (
          <div key={stat.label} className={`a-stat ${stat.tone}`}>
            {content}
          </div>
        );
      })}
    </section>
  );
}

export function SearchField(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="d-field">
      <Icon name="search" />
      <input
        type="search"
        aria-label={props.label}
        placeholder={`${props.label}...`}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      />
    </label>
  );
}

/** A filter whose options are plain texts, or pairs of value and text. */
export function SelectField(props: {
  label: string;
  value: string;
  options: readonly (string | { value: string; label: string })[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="d-field d-select">
      <Dropdown
        ariaLabel={props.label}
        value={props.value}
        options={props.options.map((option) =>
          typeof option === 'string' ? { value: option, label: option } : option,
        )}
        onChange={props.onChange}
      />
    </div>
  );
}

export function DateField(props: {
  label: string;
  value: string;
  min?: string;
  max?: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="d-field a-date">
      <span>{props.label}</span>
      <input
        type="date"
        value={props.value}
        min={props.min}
        max={props.max}
        onChange={(event) => props.onChange(event.target.value)}
      />
    </label>
  );
}

export function Tabs<T extends string>(props: {
  label: string;
  tabs: { value: T; label: string; icon?: IconName; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="d-tabs" role="group" aria-label={props.label}>
      {props.tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          className={tab.value === props.value ? 'on' : undefined}
          aria-pressed={tab.value === props.value}
          onClick={() => props.onChange(tab.value)}
        >
          {tab.icon && <Icon name={tab.icon} />}
          {tab.label}
          {tab.count !== undefined && <span className="a-count">{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function AuditIcon({ entry }: { entry: AuditEntry }) {
  const { icon, tone } = AUDIT_KINDS[entry.kind];
  return (
    <span className={`ic a-ic ${tone}`}>
      <Icon name={icon} />
    </span>
  );
}

export function AuditList({ entries }: { entries: AuditEntry[] }) {
  if (!entries.length) return <p className="empty">No activity yet.</p>;
  return (
    <ul className="d-activity a-audit">
      {entries.map((entry) => (
        <li key={entry.id}>
          <AuditIcon entry={entry} />
          <span>
            <b>{AUDIT_KINDS[entry.kind].title}</b>
            <small>{entry.detail}</small>
          </span>
          <time dateTime={entry.at}>{formatAgo(entry.at)}</time>
        </li>
      ))}
    </ul>
  );
}

export const Facts = ({ facts }: { facts: [label: string, value: ReactNode][] }) => (
  <dl className="d-facts">
    {facts.map(([label, value]) => (
      <div key={label} className="a-fact">
        <dt>{label}</dt>
        <dd>{value || '-'}</dd>
      </div>
    ))}
  </dl>
);
