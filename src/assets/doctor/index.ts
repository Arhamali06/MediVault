import ahmed from './doctor-ahmed.jpg';
import ali from './patient-ali.jpg';
import ayesha from './patient-ayesha.jpg';
import calendarClock from './calendar-clock.png';
import emptyClipboard from './empty-clipboard.png';
import fatima from './patient-fatima.jpg';
import hamza from './patient-hamza.jpg';
import maria from './patient-maria.jpg';
import reportLaptop from './report-laptop.png';
import sara from './patient-sara.jpg';
import senior from './patient-senior.jpg';
import usman from './patient-usman.jpg';

/** Photos of the sample patients; everyone else shows their initials. */
export const patientPhotos = { ali, ayesha, fatima, hamza, maria, sara, senior, usman } as const;
export type PatientPhoto = keyof typeof patientPhotos;

export const doctorImages = { ahmed, calendarClock, emptyClipboard, reportLaptop } as const;
