import { images } from '../assets';
import { doctorImages } from '../assets/doctor';
import type { ClinicDoctor } from '../types/clinic';
import { getInitials } from './initials';

/** Initials as an image, for doctors without a portrait. */
const initialsImage = (name: string): string => {
  const initials = getInitials(name.replace(/^dr\.?\s+/i, '')).replace(/[^\p{L}]/gu, '');
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#d3ece6"/><text x="50" y="51" fill="#0f5a4b" font-family="Inter,sans-serif" font-size="36" font-weight="700" text-anchor="middle" dominant-baseline="central">${initials}</text></svg>`,
  )}`;
};

/** A doctor's own photo when they uploaded one, otherwise the sample portrait. */
export const doctorPhoto = (doctor: ClinicDoctor | undefined): string => {
  if (!doctor) return images.doctor1;
  if (doctor.photo) return doctor.photo;
  if (doctor.avatar === 'ahmed') return doctorImages.ahmed;
  return images[doctor.avatar as keyof typeof images] ?? initialsImage(doctor.name);
};
