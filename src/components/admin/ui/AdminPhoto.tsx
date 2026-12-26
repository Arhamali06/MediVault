import { useAdmin } from '../../../context/AdminStore';
import { getInitials } from '../../../utils/initials';

export function AdminPhoto({ size = 44 }: { size?: number }) {
  const { profile } = useAdmin();
  const style = { width: size, height: size, fontSize: Math.round(size * 0.34) };
  return profile.photo ? (
    <img className="d-ava" src={profile.photo} alt="" style={style} />
  ) : (
    <span className="d-ava a-admin-ava" style={style} aria-hidden="true">
      {getInitials(profile.name)}
    </span>
  );
}
