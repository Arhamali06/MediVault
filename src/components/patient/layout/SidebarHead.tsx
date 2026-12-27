import type { ButtonHTMLAttributes } from 'react';
import { images } from '../../../assets';
import { Icon } from '../icons/Icon';

interface SidebarHeadProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Small line above the name, for example "Doctor". */
  panel: string;
  collapsed: boolean;
}

/** Top of the sidebar in every panel: logo, name and the button that folds the menu. */
export function SidebarHead({ panel, collapsed, ...button }: SidebarHeadProps) {
  const label = collapsed ? 'Expand menu' : 'Collapse menu';
  return (
    <div className="side-head">
      <span className="side-logo">
        <img src={images.logo} alt="" width={30} height={28} />
      </span>
      <div className="side-name">
        <small>{panel}</small>
        <b>MediVault</b>
      </div>
      <button className="collapse" type="button" aria-label={label} title={label} {...button}>
        <Icon name="panel" />
      </button>
    </div>
  );
}
