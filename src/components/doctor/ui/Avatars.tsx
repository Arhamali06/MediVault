import { patientPhotos } from '../../../assets/doctor';
import { useDoctor } from '../../../context/DoctorStore';
import type { DoctorPatient } from '../../../types/doctor';
import { doctorPhoto } from '../../../utils/doctorPhoto';
import { getInitials } from '../../../utils/initials';

/** A patient's photo, or their initials when there is none. Decorative: the name is always beside it. */
export function PatientAvatar({ patient, size = 52 }: { patient: DoctorPatient; size?: number }) {
  const photo = patient.photo && patientPhotos[patient.photo];
  const style = { width: size, height: size, fontSize: Math.round(size * 0.34) };
  return photo ? (
    <img className="d-ava" src={photo} alt="" style={style} />
  ) : (
    <span className="d-ava" style={style} aria-hidden="true">
      {getInitials(patient.name)}
    </span>
  );
}

export function DoctorPhoto({ size, className = '' }: { size?: number; className?: string }) {
  const { profile } = useDoctor();
  return (
    <img
      className={`d-ava ${className}`.trim()}
      src={doctorPhoto(profile)}
      alt=""
      style={size ? { width: size, height: size } : undefined}
    />
  );
}
