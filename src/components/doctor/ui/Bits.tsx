import type { ReactNode } from 'react';
import { doctorImages } from '../../../assets/doctor';
import type { PatientStatus, Visit } from '../../../types/doctor';
import { statusOf } from '../../../utils/schedule';
import { Icon } from '../../patient/icons/Icon';
import type { IconName } from '../../patient/icons/iconNames';

/** Banner at the top of a page. `heading` makes its title the page's <h1>. */
export function Banner(props: {
  icon: ReactNode;
  title: string;
  text: string;
  heading?: boolean;
  children?: ReactNode;
}) {
  const Title = props.heading ? 'h1' : 'h2';
  return (
    <section className="hero d-hero">
      {props.icon}
      <div className="d-hero-text">
        <Title>{props.title}</Title>
        <p>{props.text}</p>
      </div>
      {props.children && <div className="d-hero-side">{props.children}</div>}
    </section>
  );
}

/** Round icon with a small check mark, used in the banners. */
export function BannerIcon({ name }: { name: IconName }) {
  return (
    <div className="ava d-banner-icon">
      <Icon name={name} />
      <s>
        <Icon name="check" />
      </s>
    </div>
  );
}

const PATIENT_TONES: Record<PatientStatus, string> = {
  Active: 'ok',
  'Follow-up': 'wa',
  Inactive: 'off',
};
export const PatientStatusTag = ({ status }: { status: PatientStatus }) => (
  <span className={`d-tag dot ${PATIENT_TONES[status]}`}>{status}</span>
);

const VISIT_TONES: Record<ReturnType<typeof statusOf>, string> = {
  Requested: 'wa dot',
  Confirmed: 'ok',
  Completed: 'info',
  Cancelled: 'er',
  Rejected: 'er',
  'No-show': 'off',
  Expired: 'off',
};
export function VisitStatusTag({ visit }: { visit: Visit }) {
  const status = statusOf(visit);
  return (
    <span className={`d-tag ${VISIT_TONES[status]}`}>
      {status === 'Confirmed' && <Icon name="okc" />}
      {status}
    </span>
  );
}

export function Switch(props: {
  label: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      className="d-switch"
      aria-label={props.label}
      aria-checked={props.checked}
      onClick={() => props.onChange(!props.checked)}
    />
  );
}

export function CardHead(props: {
  icon: IconName;
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <div className="d-head">
      <Icon name={props.icon} />
      <div>
        <h3>{props.title}</h3>
        {props.text && <small>{props.text}</small>}
      </div>
      {props.children}
    </div>
  );
}

export function EmptyState(props: {
  text: string;
  image?: 'emptyClipboard' | 'calendarClock';
  children?: ReactNode;
}) {
  return (
    <div className="d-empty">
      <img src={doctorImages[props.image ?? 'emptyClipboard']} alt="" />
      <p>{props.text}</p>
      {props.children}
    </div>
  );
}
