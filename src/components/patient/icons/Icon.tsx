import type { SVGProps } from 'react';
import type { IconName } from './iconNames';

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
}

/** Stroke icon drawn from the shared <IconSprite /> symbols. */
export function Icon({ name, className, ...rest }: IconProps) {
  return (
    <svg
      className={className ? `i ${className}` : 'i'}
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      <use href={`#${name}`} />
    </svg>
  );
}
