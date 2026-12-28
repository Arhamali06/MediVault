import type { ReactNode } from 'react';
import type { IconName } from '../icons/iconNames';
import { Icon } from '../icons/Icon';

interface NextUpProps {
  /** Small line at the top, e.g. "Your next appointment". */
  label: string;
  /** How soon it is, e.g. "Tomorrow". */
  when?: string;
  picture?: ReactNode;
  title: string;
  text: string;
  facts?: { icon: IconName; text: string }[];
  /** One strip over the whole page instead of a card beside another one. */
  wide?: boolean;
  /** Buttons; the first one is the main one. */
  children: ReactNode;
}

/** The green card on each Overview with the one thing to look at next. */
export function NextUp(props: NextUpProps) {
  return (
    <section className={props.wide ? 'next wide' : 'next'} aria-label={props.label}>
      <p className="next-label">
        {props.label}
        {props.when && <span>{props.when}</span>}
      </p>
      <div className="next-who">
        {props.picture}
        <div>
          <h3>{props.title}</h3>
          <p>{props.text}</p>
        </div>
      </div>
      {!!props.facts?.length && (
        <ul className="next-facts">
          {props.facts.map((fact) => (
            <li key={fact.text}>
              <Icon name={fact.icon} /> {fact.text}
            </li>
          ))}
        </ul>
      )}
      <div className="next-actions">{props.children}</div>
    </section>
  );
}
