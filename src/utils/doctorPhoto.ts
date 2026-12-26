import { images } from '../assets';
import { doctorImages } from '../assets/doctor';
import type { ClinicDoctor } from '../types/clinic';

/** A doctor's own photo when they uploaded one, otherwise the sample portrait. */
export const doctorPhoto = (doctor: ClinicDoctor | undefined): string => {
  if (!doctor) return images.doctor1;
  if (doctor.photo) return doctor.photo;
  return doctor.avatar === 'ahmed' ? doctorImages.ahmed : images[doctor.avatar];
};
