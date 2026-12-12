import { cx } from '../../utils/classNames';
import type { SignupRole } from '../../types/auth';
import Icon from './ui/Icon';

export interface RoleOption {
  id: SignupRole;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  perks: readonly string[];
}

interface RoleCardProps { option: RoleOption; selected: boolean; onSelect: (role: SignupRole) => void }

export default function RoleCard({ option, selected, onSelect }: RoleCardProps) {
  return (
    <button
      type="button" role="radio" aria-checked={selected}
      className={cx('role', selected && 'is-selected')} onClick={() => onSelect(option.id)}
    >
      <span className="role__check"><Icon name="check" size={14} /></span>
      <span className="role__art"><img src={option.image} alt={option.imageAlt} /></span>
      <span className="role__title">{option.title}</span>
      <span className="role__desc">{option.description}</span>
      <span className="role__perks">{option.perks.map((p) => <span key={p}>{p}</span>)}</span>
    </button>
  );
}
