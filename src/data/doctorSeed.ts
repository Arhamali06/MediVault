import type { PatientPhoto } from '../assets/doctor';
import type {
  Activity,
  Availability,
  DoctorPatient,
  DoctorPreferences,
  DoctorProfile,
  DoctorState,
  PatientRecord,
  PatientStatus,
  RecordCategory,
  Visit,
  VisitStatus,
  VisitType,
} from '../types/doctor';
import { dateKeyFromToday, fromDateKey, todayKey } from '../utils/dates';
import { createId } from '../utils/id';
import { formatTime, slotTaken } from '../utils/schedule';

/**
 * Sample data for the doctor dashboard. Dates are relative to today, so the demo never looks out of
 * date. Everything is generated without randomness: a fresh browser always shows the same clinic.
 */

const TOTAL_PATIENTS = 247;
const TOTAL_RECORDS = 342;

export const DEFAULT_PROFILE: DoctorProfile = {
  fullName: 'Dr. Ahmed Khan',
  displayName: 'Dr. Ahmed Khan',
  specialization: 'Cardiologist',
  experience: '8+ Years',
  hospital: 'City Heart Clinic',
  licenseNumber: 'MED-2025-12345',
  phone: '+92 300 1234567',
  email: 'ahmed.khan@medivault.com',
  address: 'Lahore, Pakistan',
  photo: '',
};

export const DEFAULT_PREFERENCES: DoctorPreferences = {
  appointmentReminders: true,
  recordAlerts: true,
  productUpdates: true,
  assistantNotifications: false,
  assistantUsesRecords: true,
  shareActivity: false,
};

const morning = { from: 9 * 60, to: 12 * 60 };
const evening = { from: 15 * 60, to: 18 * 60 };

export const createAvailability = (): Availability => ({
  week: [
    { day: 'Monday', enabled: true, slots: [morning, evening] },
    { day: 'Tuesday', enabled: true, slots: [morning, evening] },
    { day: 'Wednesday', enabled: true, slots: [{ from: 9 * 60, to: 13 * 60 }] },
    { day: 'Thursday', enabled: true, slots: [evening] },
    { day: 'Friday', enabled: true, slots: [morning] },
    { day: 'Saturday', enabled: false, slots: [] },
    { day: 'Sunday', enabled: false, slots: [] },
  ],
  unavailableOn: '',
  message:
    'I am unavailable today due to an emergency. Please select another available date. Sorry for the inconvenience.',
  vacation: { enabled: false, from: dateKeyFromToday(14), to: dateKeyFromToday(18) },
});

/* ---- Patients ---- */

const bornYearsAgo = (years: number, extraDays: number): string =>
  dateKeyFromToday(-Math.round(years * 365.25) - extraDays);

const FEATURED: {
  id: string;
  pid: string;
  name: string;
  gender: DoctorPatient['gender'];
  age: number;
  city: string;
  status: PatientStatus;
  conditions: string[];
  summary: string;
  lastVisitDaysAgo: number;
  photo: PatientPhoto;
}[] = [
  {
    id: 'pat-124',
    pid: 'MV-00124',
    name: 'Ayesha Khan',
    gender: 'Female',
    age: 28,
    city: 'Lahore',
    status: 'Active',
    conditions: ['Hypertension', 'Allergies: Pollen', 'Vitamin D Deficiency'],
    summary:
      'Ayesha Khan has a history of mild hypertension, managed with regular medication. Recent checkup shows stable condition with normal vital signs.',
    lastVisitDaysAgo: 11,
    photo: 'ayesha',
  },
  {
    id: 'pat-123',
    pid: 'MV-00123',
    name: 'Usman Ali',
    gender: 'Male',
    age: 32,
    city: 'Lahore',
    status: 'Active',
    conditions: ['High Cholesterol'],
    summary:
      'Usman Ali is being followed for raised cholesterol. Values are improving with diet changes and medication, with no reported chest pain.',
    lastVisitDaysAgo: 16,
    photo: 'usman',
  },
  {
    id: 'pat-122',
    pid: 'MV-00122',
    name: 'Fatima Noor',
    gender: 'Female',
    age: 26,
    city: 'Gujrat',
    status: 'Active',
    conditions: ['Iron Deficiency', 'Palpitations'],
    summary:
      'Fatima Noor reported occasional palpitations. Resting ECG was normal and iron deficiency is being treated. Repeat blood work is due.',
    lastVisitDaysAgo: 21,
    photo: 'fatima',
  },
  {
    id: 'pat-121',
    pid: 'MV-00121',
    name: 'Hamza Ahmed',
    gender: 'Male',
    age: 30,
    city: 'Islamabad',
    status: 'Active',
    conditions: ['Asthma'],
    summary:
      'Hamza Ahmed has well-controlled asthma and was referred for a heart check before surgery. No cardiac concerns were found.',
    lastVisitDaysAgo: 25,
    photo: 'hamza',
  },
  {
    id: 'pat-120',
    pid: 'MV-00120',
    name: 'Sara Khan',
    gender: 'Female',
    age: 35,
    city: 'Karachi',
    status: 'Follow-up',
    conditions: ['Arrhythmia', 'Hypertension'],
    summary:
      'Sara Khan is under follow-up for an irregular heartbeat. Rhythm has been stable since the medication change; a review is scheduled.',
    lastVisitDaysAgo: 28,
    photo: 'sara',
  },
  {
    id: 'pat-119',
    pid: 'MV-00119',
    name: 'Ali Raza',
    gender: 'Male',
    age: 40,
    city: 'Faisalabad',
    status: 'Inactive',
    conditions: ['Diabetes Type 2'],
    summary:
      'Ali Raza has type 2 diabetes with satisfactory control at the last visit. No appointment is currently planned.',
    lastVisitDaysAgo: 31,
    photo: 'ali',
  },
];

const FEMALE_NAMES = [
  'Maria',
  'Zainab',
  'Hira',
  'Sana',
  'Mahnoor',
  'Iqra',
  'Amna',
  'Rabia',
  'Noor',
  'Laiba',
  'Kiran',
  'Saima',
];
const MALE_NAMES = [
  'Tariq',
  'Bilal',
  'Hassan',
  'Omar',
  'Imran',
  'Faisal',
  'Saad',
  'Zeeshan',
  'Kamran',
  'Adeel',
  'Junaid',
  'Waqas',
];
const LAST_NAMES = [
  'Mahmood',
  'Iqbal',
  'Hussain',
  'Malik',
  'Butt',
  'Sheikh',
  'Siddiqui',
  'Chaudhry',
  'Qureshi',
  'Farooq',
  'Aslam',
];
const CITIES = ['Lahore', 'Karachi', 'Islamabad', 'Gujrat', 'Multan', 'Faisalabad', 'Peshawar'];
export const CONDITIONS = [
  'Hypertension',
  'High Cholesterol',
  'Arrhythmia',
  'Diabetes Type 2',
  'Asthma',
  'Heart Failure',
  'Palpitations',
];

const emailFor = (name: string, suffix = ''): string =>
  `${name.toLowerCase().replace(/[^a-z]+/g, '.')}${suffix}@email.com`;

function createPatients(): DoctorPatient[] {
  const featured = FEATURED.map<DoctorPatient>(({ age, lastVisitDaysAgo, ...patient }, index) => ({
    ...patient,
    dateOfBirth: bornYearsAgo(age, 60 + index * 9),
    phone: `+92 300 12345${67 + index}`,
    email: emailFor(patient.name),
    city: `${patient.city}, Pakistan`,
    lastVisit: dateKeyFromToday(-lastVisitDaysAgo),
    registeredOn: dateKeyFromToday(index < 3 ? -(4 + index * 6) : -(200 + index * 30)),
  }));
  const taken = new Set(FEATURED.map((patient) => Number(patient.pid.slice(3))));
  const others: DoctorPatient[] = [];
  for (let number = TOTAL_PATIENTS; number >= 1; number -= 1) {
    if (taken.has(number)) continue;
    const i = others.length;
    const female = i % 2 === 0;
    const first = (female ? FEMALE_NAMES : MALE_NAMES)[Math.floor(i / 2) % 12];
    const name = `${first} ${LAST_NAMES[(i * 7 + Math.floor(i / 24)) % LAST_NAMES.length]}`;
    const condition = CONDITIONS[i % CONDITIONS.length];
    const status: PatientStatus = i % 9 === 4 ? 'Inactive' : i % 6 === 3 ? 'Follow-up' : 'Active';
    others.push({
      id: `pat-${number}`,
      pid: `MV-${String(number).padStart(5, '0')}`,
      name,
      gender: female ? 'Female' : 'Male',
      dateOfBirth: bornYearsAgo(i === 1 ? 61 : 21 + ((i * 11) % 52), (i * 17) % 300),
      phone: `+92 3${10 + (i % 38)} ${String(2000000 + i * 7919).slice(0, 7)}`,
      email: emailFor(name, String(number)),
      city: `${CITIES[i % CITIES.length]}, Pakistan`,
      status,
      conditions: i % 5 === 2 ? [condition, CONDITIONS[(i + 3) % CONDITIONS.length]] : [condition],
      summary: `${name} is being followed for ${condition.toLowerCase()}. ${
        status === 'Inactive'
          ? 'There has been no recent visit and no appointment is planned.'
          : 'The condition was stable at the last visit and treatment continues unchanged.'
      }`,
      lastVisit: dateKeyFromToday(-(33 + ((i * 5) % 150))),
      // Nine registrations in the last 30 days, plus three of the patients above.
      registeredOn: dateKeyFromToday(i < 9 ? -(1 + i * 3) : -(35 + ((i * 13) % 700))),
      ...(i === 0 ? { photo: 'maria' as const } : i === 1 ? { photo: 'senior' as const } : {}),
    });
  }
  return [...featured, ...others];
}

/* ---- Records ---- */

type RecordTemplate = Omit<PatientRecord, 'id' | 'patientId' | 'date'>;

const template = (
  category: RecordCategory,
  title: string,
  sizeMb: number,
  summary: string,
  findings: string[],
): RecordTemplate => ({ category, title, sizeMb, summary, findings });

const TEMPLATES: RecordTemplate[] = [
  template(
    'Medical Report',
    'General Health Checkup',
    2.4,
    'Routine checkup with stable vital signs.',
    [
      'Blood pressure 124/80 mmHg',
      'Resting heart rate 72 bpm',
      'No abnormal findings on examination',
    ],
  ),
  template(
    'Prescription',
    'Pain Relief Medication',
    1.1,
    'Short course of pain relief, to be taken after meals.',
    ['Paracetamol 500 mg when needed', 'Stop and call the clinic if a rash appears'],
  ),
  template('Lab Report', 'Blood Test Results', 3.2, 'Complete blood count and vitamin levels.', [
    'Hemoglobin 13.1 g/dL (normal)',
    'White blood cells within normal range',
    'Vitamin D 18 ng/mL (low)',
  ]),
  template(
    'Medical History',
    'Past Diagnoses & Conditions',
    0.8,
    'Overview of earlier diagnoses and family history.',
    ['Family history of high blood pressure', 'No previous surgery'],
  ),
  template('Consultation Notes', "Doctor's Notes", 1.3, 'Notes from the last consultation.', [
    'Symptoms improved since the previous visit',
    'Advised 30 minutes of walking a day',
    'Review again in four weeks',
  ]),
  template('Medical Report', 'ECG Report', 1.9, 'Resting 12-lead ECG.', [
    'Normal sinus rhythm',
    'No signs of ischemia',
  ]),
  template('Lab Report', 'Lipid Profile', 1.4, 'Fasting cholesterol panel.', [
    'Total cholesterol 205 mg/dL (borderline)',
    'HDL 48 mg/dL',
    'Triglycerides 140 mg/dL (normal)',
  ]),
  template(
    'Prescription',
    'Blood Pressure Medication',
    0.9,
    'Daily medication for blood pressure control.',
    ['Amlodipine 5 mg once daily', 'Record home blood pressure twice a week'],
  ),
  template('Medical Report', 'Echocardiogram', 4.6, 'Ultrasound of the heart.', [
    'Ejection fraction 60% (normal)',
    'Valves working normally',
  ]),
  template(
    'Consultation Notes',
    'Follow-up Notes',
    0.7,
    'Short follow-up after a medication change.',
    ['Medication is well tolerated', 'No dizziness reported'],
  ),
  template(
    'Lab Report',
    'Kidney Function Test',
    1.2,
    'Kidney function before continuing medication.',
    ['Creatinine 0.9 mg/dL (normal)', 'eGFR above 90'],
  ),
  template('Medical History', 'Vaccination History', 0.5, 'Vaccinations on file.', [
    'Tetanus booster up to date',
    'Influenza vaccine due this season',
  ]),
];

const AYESHA_DAYS_AGO = [11, 16, 21, 28, 36, 58, 76, 95, 120, 150, 210, 330];

function createRecords(patients: DoctorPatient[]): PatientRecord[] {
  const records = AYESHA_DAYS_AGO.map<PatientRecord>((days, index) => ({
    ...TEMPLATES[index],
    id: `prec-${index + 1}`,
    patientId: patients[0].id,
    date: dateKeyFromToday(-days),
  }));
  // Several records for the other featured patients, then one or two each until the total is reached.
  const owners = patients.slice(1, 6).flatMap((patient) => Array(6).fill(patient));
  for (let i = 6; owners.length + records.length < TOTAL_RECORDS; i += 1) {
    owners.push(patients[i < patients.length ? i : 6 + (i - patients.length)]);
  }
  owners.forEach((patient, index) => {
    records.push({
      ...TEMPLATES[(index * 5) % TEMPLATES.length],
      id: `prec-${AYESHA_DAYS_AGO.length + index + 1}`,
      patientId: patient.id,
      date: dateKeyFromToday(-(14 + ((index * 23) % 340))),
    });
  });
  return records;
}

/* ---- Visits ---- */

type VisitSeed = [patient: number, time: string, type: VisitType];

const TODAY: VisitSeed[] = [
  [0, '09:00 AM', 'Follow-up'],
  [1, '10:30 AM', 'Routine Checkup'],
  [2, '01:00 PM', 'Lab Results Review'],
  [3, '03:00 PM', 'Consultation'],
  [6, '03:30 PM', 'Consultation'],
  [7, '04:00 PM', 'Follow-up'],
  [9, '04:30 PM', 'Routine Checkup'],
  [11, '05:00 PM', 'Consultation'],
];
const COMING: [day: number, ...VisitSeed][] = [
  [1, 3, '09:00 AM', 'Consultation'],
  [1, 4, '11:00 AM', 'Follow-up'],
  [2, 8, '03:30 PM', 'Consultation'],
  [3, 0, '09:00 AM', 'Follow-up'],
  [4, 10, '10:30 AM', 'Lab Results Review'],
  [6, 12, '04:00 PM', 'Routine Checkup'],
];
const REQUESTS: [day: number, ...VisitSeed][] = [
  [1, 0, '10:00 AM', 'Consultation'],
  [1, 1, '11:30 AM', 'Consultation'],
  [2, 2, '02:00 PM', 'Follow-up'],
];
const TYPES: VisitType[] = ['Consultation', 'Follow-up', 'Routine Checkup', 'Lab Results Review'];

function makeVisit(
  patients: DoctorPatient[],
  day: number,
  [patient, time, type]: VisitSeed,
  status: VisitStatus,
): Visit {
  return {
    id: createId('visit'),
    patientId: patients[patient % patients.length].id,
    date: dateKeyFromToday(day),
    time,
    type,
    status,
  };
}

const comingVisits = (patients: DoctorPatient[]): Visit[] =>
  COMING.map(([day, ...seed]) => makeVisit(patients, day, seed, 'Confirmed'));
const requestVisits = (patients: DoctorPatient[]): Visit[] =>
  REQUESTS.map(([day, ...seed]) => makeVisit(patients, day, seed, 'Pending'));

function createVisits(patients: DoctorPatient[]): Visit[] {
  // Seven visits yesterday, then two a day: 35 past visits with 2 cancellations and 1 no-show.
  const past = Array.from({ length: 35 }, (_, i) => {
    const day = i < 7 ? 1 : 2 + Math.floor((i - 7) / 2);
    const time = formatTime(9 * 60 + (i < 7 ? i : (i % 2) * 3) * 60);
    const status: VisitStatus =
      i === 12 || i === 23 ? 'Cancelled' : i === 17 ? 'No-show' : 'Completed';
    return makeVisit(patients, -day, [14 + i, time, TYPES[i % TYPES.length]], status);
  });
  return [
    ...TODAY.map((seed) => makeVisit(patients, 0, seed, 'Confirmed')),
    ...comingVisits(patients),
    ...requestVisits(patients),
    ...past,
  ];
}

/**
 * On a new day, adds that day's sample visits (and new requests once the old ones have passed), so
 * a returning browser still has a schedule to show. Nothing the doctor saved is changed.
 */
export function refreshSampleVisits(state: DoctorState): DoctorState {
  const today = todayKey();
  if (state.sampleDay === today || state.patients.length < 13) return state;
  const { availability, patients, visits } = state;
  const { vacation } = availability;
  const away =
    availability.unavailableOn === today ||
    (vacation.enabled && today >= vacation.from && today <= vacation.to);
  const added: Visit[] = [];
  if (!away && !visits.some((visit) => visit.date === today)) {
    added.push(...TODAY.map((seed) => makeVisit(patients, 0, seed, 'Confirmed')));
  }
  if (!away && !visits.some((visit) => visit.date > today && visit.status === 'Confirmed')) {
    added.push(...comingVisits(patients));
  }
  if (!away && !visits.some((visit) => visit.date > today && visit.status === 'Pending')) {
    added.push(...requestVisits(patients));
  }
  const free = added.filter((visit) => !slotTaken(visits, visit.date, visit.time));
  return { ...state, sampleDay: today, visits: [...free, ...visits] };
}

/* ---- Activity and notifications ---- */

const hoursAgo = (hours: number): string => new Date(Date.now() - hours * 3600000).toISOString();

const createActivity = (): Activity[] => [
  {
    id: 'act-1',
    kind: 'record',
    title: 'New medical record uploaded',
    detail: 'by Ayesha Khan',
    at: hoursAgo(2),
    patientId: 'pat-124',
  },
  {
    id: 'act-2',
    kind: 'appointment',
    title: 'Appointment requested',
    detail: 'by Usman Ali',
    at: hoursAgo(3),
    patientId: 'pat-123',
  },
  {
    id: 'act-3',
    kind: 'access',
    title: 'Record access granted',
    detail: 'to Dr. Sarah Ahmed',
    at: hoursAgo(4),
    patientId: 'pat-124',
  },
  {
    id: 'act-4',
    kind: 'patient',
    title: 'New patient registered',
    detail: 'Fatima Noor',
    at: hoursAgo(5),
    patientId: 'pat-122',
  },
];

export function createSampleState(): DoctorState {
  const patients = createPatients();
  return {
    sampleDay: todayKey(),
    patients,
    visits: createVisits(patients),
    records: createRecords(patients),
    shares: [
      {
        id: 'dshare-1',
        patientId: 'pat-124',
        doctorName: 'Dr. Sarah Ahmed',
        specialty: 'Endocrinologist',
        permission: 'View Only',
        sharedOn: todayKey(),
      },
      {
        id: 'dshare-2',
        patientId: 'pat-124',
        doctorName: 'Dr. Usman Malik',
        specialty: 'General Physician',
        permission: 'View and Download',
        sharedOn: dateKeyFromToday(-20),
      },
    ],
    activity: createActivity(),
    notifications: [
      {
        id: 'dnote-2',
        text: 'Ayesha Khan uploaded a new medical record.',
        createdAt: hoursAgo(2),
        read: false,
      },
      {
        id: 'dnote-1',
        text: 'You have new appointment requests waiting for a reply.',
        createdAt: hoursAgo(3),
        read: false,
      },
    ],
    availability: createAvailability(),
    profile: DEFAULT_PROFILE,
    preferences: DEFAULT_PREFERENCES,
    messages: [],
  };
}

/** Month name and year for calendar headings. */
export const monthLabel = (key: string): string =>
  fromDateKey(key).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
