import { Link } from 'react-router-dom';
import { images } from '../../../assets';

/** Logo in the middle of the header. Phones only: wider screens show it in the sidebar. */
export function HeaderLogo({ home }: { home: string }) {
  return (
    <Link className="top-logo" to={home} aria-label="MediVault, go to Home">
      <img src={images.logo} alt="" width={36} height={33} />
      <b>MediVault</b>
    </Link>
  );
}
