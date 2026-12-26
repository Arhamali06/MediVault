import type { PatientPhoto } from '../assets/doctor';
import type {
  Activity,
  Appointment,
  AppointmentStatus,
  Availability,
  CareNote,
  CareState,
  ClinicDoctor,
  ClinicPatient,
  ClinicState,
  DoctorDetails,
  HistoryEntry,
  MedicalRecord,
  Notice,
  RecordShare,
  VisitType,
} from '../types/clinic';
import type { DoctorPreferences } from '../types/doctor';
import { dateKeyFromToday, fromDateKey, todayKey } from '../utils/dates';
import { createId } from '../utils/id';
import { formatTime, slotTaken } from '../utils/schedule';
import { SAMPLE_APPLICANTS, withAdminData } from './adminSeed';
import { SAMPLE_DOCTORS, SAMPLE_HISTORY, SAMPLE_RECORDS } from './mockData';

/**
 * Sample data for the shared clinic store. Most dates are relative to today, so the demo never looks
 * out of date. Everything is generated without randomness: a fresh browser always shows the same clinic.
 */

const TOTAL_PATIENTS = 247;
const TOTAL_RECORDS = 342;

/** Ids of the people who can sign in (config/mockAuth.ts). */
export const PATIENT_ARHAM = 'pat-arham';
export const PATIENT_AYESHA = 'pat-124';
export const DOCTOR_AHMED = 'doc-7';
export const DOCTOR_SANA = 'doc-2';
/** Has asked for an appointment, but no doctor has accepted one yet. */
const PATIENT_NEW = 'pat-248';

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

/** A doctor who has just registered: not verified, no reviews, and default working hours. */
export const newDoctor = (id: string, details: Partial<DoctorDetails>): ClinicDoctor => ({
  id,
  name: '',
  displayName: '',
  specialty: '',
  qualifications: '',
  experience: 0,
  about: '',
  hospital: '',
  licenseNumber: '',
  phone: '',
  email: '',
  address: '',
  photo: '',
  ...details,
  fee: null,
  rating: 0,
  reviews: 0,
  avatar: 'none',
  verification: 'Pending',
  schedule: createDefaultAvailability(),
});

/** Hours of the doctors whose own schedule is not part of the sample. */
const createDefaultAvailability = (): Availability => {
  const schedule = createAvailability();
  return {
    ...schedule,
    week: schedule.week.map((day) =>
      day.day === 'Sunday'
        ? day
        : { ...day, enabled: true, slots: [morning, { from: 14 * 60, to: 17 * 60 }] },
    ),
  };
};

export const createDoctors = (): ClinicDoctor[] =>
  [...SAMPLE_DOCTORS, ...SAMPLE_APPLICANTS].map((doctor) => ({
    ...doctor,
    schedule: doctor.id === DOCTOR_AHMED ? createAvailability() : createDefaultAvailability(),
  }));

/* ---- Patients ---- */

/** Sample patient before it is split into the person and the notes of Dr. Ahmed Khan. */
interface PatientSeed {
  id: string;
  pid: string;
  name: string;
  gender: 'Female' | 'Male';
  dateOfBirth: string;
  phone: string;
  email: string;
  address: string;
  status: CareState;
  conditions: string[];
  summary: string;
  /** Days since the completed appointment that made them a patient. */
  firstVisitDaysAgo: number;
  photo?: PatientPhoto;
}

const bornYearsAgo = (years: number, extraDays: number): string =>
  dateKeyFromToday(-Math.round(years * 365.25) - extraDays);

const FEATURED: {
  id: string;
  pid: string;
  name: string;
  gender: PatientSeed['gender'];
  age: number;
  city: string;
  status: CareState;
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

function createPatientSeeds(): PatientSeed[] {
  const featured = FEATURED.map<PatientSeed>(
    ({ age, lastVisitDaysAgo, city, ...patient }, index) => ({
      ...patient,
      dateOfBirth: bornYearsAgo(age, 60 + index * 9),
      phone: `+92 300 12345${67 + index}`,
      email: emailFor(patient.name),
      address: `${city}, Pakistan`,
      firstVisitDaysAgo: lastVisitDaysAgo,
    }),
  );
  const taken = new Set(FEATURED.map((patient) => Number(patient.pid.slice(3))));
  const others: PatientSeed[] = [];
  for (let number = TOTAL_PATIENTS; number >= 1; number -= 1) {
    if (taken.has(number)) continue;
    const i = others.length;
    const female = i % 2 === 0;
    const first = (female ? FEMALE_NAMES : MALE_NAMES)[Math.floor(i / 2) % 12];
    const name = `${first} ${LAST_NAMES[(i * 7 + Math.floor(i / 24)) % LAST_NAMES.length]}`;
    const condition = CONDITIONS[i % CONDITIONS.length];
    const status: CareState = i % 9 === 4 ? 'Inactive' : i % 6 === 3 ? 'Follow-up' : 'Active';
    others.push({
      id: `pat-${number}`,
      pid: `MV-${String(number).padStart(5, '0')}`,
      name,
      gender: female ? 'Female' : 'Male',
      dateOfBirth: bornYearsAgo(i === 1 ? 61 : 21 + ((i * 11) % 52), (i * 17) % 300),
      phone: `+92 3${10 + (i % 38)} ${String(2000000 + i * 7919).slice(0, 7)}`,
      email: emailFor(name, String(number)),
      address: `${CITIES[i % CITIES.length]}, Pakistan`,
      status,
      conditions: i % 5 === 2 ? [condition, CONDITIONS[(i + 3) % CONDITIONS.length]] : [condition],
      summary: `${name} is being followed for ${condition.toLowerCase()}. ${
        status === 'Inactive'
          ? 'There has been no recent visit and no appointment is planned.'
          : 'The condition was stable at the last visit and treatment continues unchanged.'
      }`,
      // Nine new patients in the last 30 days, plus some of the featured ones.
      firstVisitDaysAgo: i < 9 ? 2 + i * 3 : 33 + ((i * 5) % 150),
      ...(i === 0 ? { photo: 'maria' as const } : i === 1 ? { photo: 'senior' as const } : {}),
    });
  }
  return [...featured, ...others];
}

const toPatient = (seed: PatientSeed): ClinicPatient => ({
  id: seed.id,
  pid: seed.pid,
  name: seed.name,
  displayName: '',
  gender: seed.gender,
  dateOfBirth: seed.dateOfBirth,
  bloodGroup: '',
  phone: seed.phone,
  email: seed.email,
  address: seed.address,
  savedDoctorIds: [],
  ...(seed.photo && { photo: seed.photo }),
});

/** People who are not patients of Dr. Ahmed Khan (yet). */
const OTHER_PEOPLE: ClinicPatient[] = [
  {
    id: PATIENT_ARHAM,
    pid: 'MV-00249',
    name: 'Arham Ali',
    displayName: '',
    gender: 'Male',
    dateOfBirth: '2000-03-14',
    bloodGroup: 'B+',
    phone: '+92 300 0000000',
    email: 'arham@example.com',
    address: 'Gujrat, Punjab, Pakistan',
    savedDoctorIds: [],
  },
  {
    id: PATIENT_NEW,
    pid: 'MV-00248',
    name: 'Ali Haider',
    displayName: '',
    gender: 'Male',
    dateOfBirth: '1994-08-21',
    bloodGroup: '',
    phone: '+92 301 5550148',
    email: 'ali.haider@email.com',
    address: 'Gujrat, Pakistan',
    savedDoctorIds: [],
  },
  // Just registered: no appointment yet.
  ...(
    [
      ['pat-250', 'Hania Sheikh', 'Female', '1999-02-11', '+92 312 4410250'],
      ['pat-251', 'Rehan Aslam', 'Male', '1988-10-03', '+92 333 4410251'],
      ['pat-252', 'Nimra Javed', 'Female', '2001-06-27', '+92 345 4410252'],
    ] as const
  ).map<ClinicPatient>(([id, name, gender, dateOfBirth, phone]) => ({
    id,
    pid: `MV-00${id.slice(4)}`,
    name,
    displayName: '',
    gender,
    dateOfBirth,
    bloodGroup: '',
    phone,
    email: emailFor(name),
    address: 'Lahore, Pakistan',
    savedDoctorIds: [],
  })),
];

const createCareNotes = (seeds: PatientSeed[]): CareNote[] =>
  seeds.map((seed) => ({
    id: `care-${seed.id}`,
    doctorId: DOCTOR_AHMED,
    patientId: seed.id,
    status: seed.status,
    conditions: seed.conditions,
    summary: seed.summary,
  }));

/* ---- Records ---- */

const atNoon = (key: string): string => new Date(`${key}T12:00:00`).toISOString();

type RecordTemplate = Pick<MedicalRecord, 'category' | 'title' | 'summary' | 'findings'> & {
  sizeMb: number;
};

const template = (
  category: string,
  title: string,
  sizeMb: number,
  summary: string,
  findings: string[],
): RecordTemplate => ({ category, title, sizeMb, summary, findings });

const TEMPLATES: RecordTemplate[] = [
  template('Reports', 'General Health Checkup', 2.4, 'Routine checkup with stable vital signs.', [
    'Blood pressure 124/80 mmHg',
    'Resting heart rate 72 bpm',
    'No abnormal findings on examination',
  ]),
  template(
    'Prescriptions',
    'Pain Relief Medication',
    1.1,
    'Short course of pain relief, to be taken after meals.',
    ['Paracetamol 500 mg when needed', 'Stop and call the clinic if a rash appears'],
  ),
  template('Blood Tests', 'Blood Test Results', 3.2, 'Complete blood count and vitamin levels.', [
    'Hemoglobin 13.1 g/dL (normal)',
    'White blood cells within normal range',
    'Vitamin D 18 ng/mL (low)',
  ]),
  template(
    'Other',
    'Past Diagnoses & Conditions',
    0.8,
    'Overview of earlier diagnoses and family history.',
    ['Family history of high blood pressure', 'No previous surgery'],
  ),
  template('Other', "Doctor's Notes", 1.3, 'Notes from the last consultation.', [
    'Symptoms improved since the previous visit',
    'Advised 30 minutes of walking a day',
    'Review again in four weeks',
  ]),
  template('Reports', 'ECG Report', 1.9, 'Resting 12-lead ECG.', [
    'Normal sinus rhythm',
    'No signs of ischemia',
  ]),
  template('Blood Tests', 'Lipid Profile', 1.4, 'Fasting cholesterol panel.', [
    'Total cholesterol 205 mg/dL (borderline)',
    'HDL 48 mg/dL',
    'Triglycerides 140 mg/dL (normal)',
  ]),
  template(
    'Prescriptions',
    'Blood Pressure Medication',
    0.9,
    'Daily medication for blood pressure control.',
    ['Amlodipine 5 mg once daily', 'Record home blood pressure twice a week'],
  ),
  template('Reports', 'Echocardiogram', 4.6, 'Ultrasound of the heart.', [
    'Ejection fraction 60% (normal)',
    'Valves working normally',
  ]),
  template('Other', 'Follow-up Notes', 0.7, 'Short follow-up after a medication change.', [
    'Medication is well tolerated',
    'No dizziness reported',
  ]),
  template(
    'Blood Tests',
    'Kidney Function Test',
    1.2,
    'Kidney function before continuing medication.',
    ['Creatinine 0.9 mg/dL (normal)', 'eGFR above 90'],
  ),
  template('Other', 'Vaccination History', 0.5, 'Vaccinations on file.', [
    'Tetanus booster up to date',
    'Influenza vaccine due this season',
  ]),
];

const AYESHA_DAYS_AGO = [11, 16, 21, 28, 36, 58, 76, 95, 120, 150, 210, 330];

function makeRecord(
  { sizeMb, ...template }: RecordTemplate,
  id: string,
  patientId: string,
  daysAgo: number,
): MedicalRecord {
  return {
    ...template,
    id,
    patientId,
    provider: 'City Heart Clinic',
    recordDate: dateKeyFromToday(-daysAgo),
    uploadedAt: atNoon(dateKeyFromToday(1 - daysAgo)),
    description: '',
    fileType: 'PDF',
    fileName: `${template.title}.pdf`,
    sizeBytes: Math.round(sizeMb * 1024 * 1024),
    status: 'Processed',
    uploaded: false,
  };
}

function createRecords(seeds: PatientSeed[]): MedicalRecord[] {
  const records = AYESHA_DAYS_AGO.map((days, index) =>
    makeRecord(TEMPLATES[index], `prec-${index + 1}`, PATIENT_AYESHA, days),
  );
  // Several records for the other featured patients, then one or two each until the total is reached.
  const owners: PatientSeed[] = seeds.slice(1, 6).flatMap((seed) => Array(6).fill(seed));
  for (let i = 6; owners.length + records.length < TOTAL_RECORDS; i += 1) {
    owners.push(seeds[i < seeds.length ? i : 6 + (i - seeds.length)]);
  }
  owners.forEach((seed, index) => {
    records.push(
      makeRecord(
        TEMPLATES[(index * 5) % TEMPLATES.length],
        `prec-${AYESHA_DAYS_AGO.length + index + 1}`,
        seed.id,
        14 + ((index * 23) % 340),
      ),
    );
  });
  return [...SAMPLE_RECORDS.map((record) => ({ ...record, patientId: PATIENT_ARHAM })), ...records];
}

/* ---- Shares ---- */

const share = (
  id: string,
  patientId: string,
  doctorId: string,
  recordIds: string[],
  permission: RecordShare['permission'],
  sharedDaysAgo: number,
): RecordShare => ({
  id,
  patientId,
  doctorId,
  recordIds,
  permission,
  expiresAt: dateKeyFromToday(180),
  createdAt: dateKeyFromToday(-sharedDaysAgo),
  status: 'Active',
});

/** Some patients share everything, some share a part and some share nothing with their doctor. */
function createShares(seeds: PatientSeed[], records: MedicalRecord[]): RecordShare[] {
  const idsOf = (patientId: string) =>
    records.filter((record) => record.patientId === patientId).map((record) => record.id);
  const withAhmed = seeds.flatMap((seed, index) => {
    const ids = idsOf(seed.id);
    const count = index === 0 ? 8 : index < 6 ? 4 : index % 3 === 2 ? 0 : ids.length;
    const permission = index % 4 === 3 ? 'View Only' : 'View and Download';
    return count
      ? [share(`share-${seed.id}`, seed.id, DOCTOR_AHMED, ids.slice(0, count), permission, 5)]
      : [];
  });
  return [
    share('share-1', PATIENT_ARHAM, 'doc-1', ['rec-1', 'rec-2'], 'View Only', 16),
    share('share-2', PATIENT_ARHAM, DOCTOR_SANA, ['rec-1'], 'View and Download', 21),
    share('share-3', PATIENT_ARHAM, 'doc-4', ['rec-3'], 'View Only', 25),
    share('share-4', PATIENT_AYESHA, DOCTOR_SANA, ['prec-1', 'prec-10'], 'View Only', 12),
    ...withAhmed,
  ];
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

const REASONS: Record<VisitType, string> = {
  Consultation: 'Chest discomfort after exercise',
  'Follow-up': 'Review of the current treatment',
  'Routine Checkup': 'Yearly heart checkup',
  'Lab Results Review': 'Discuss the latest test results',
};

interface VisitInput {
  patientId: string;
  day: number;
  time: string;
  type: VisitType;
  status: AppointmentStatus;
  doctorId?: string;
  reason?: string;
  id?: string;
}

function makeVisit({ doctorId = DOCTOR_AHMED, day, ...input }: VisitInput): Appointment {
  const asked = atNoon(dateKeyFromToday(Math.min(day, 0) - 3));
  return {
    id: input.id ?? createId('appointment'),
    patientId: input.patientId,
    doctorId,
    date: dateKeyFromToday(day),
    time: input.time,
    type: input.type,
    reason: input.reason ?? REASONS[input.type],
    fee: SAMPLE_DOCTORS.find((doctor) => doctor.id === doctorId)?.fee ?? null,
    status: input.status,
    createdAt: asked,
    acceptedAt: input.status === 'Requested' || input.status === 'Rejected' ? '' : asked,
    hiddenForPatient: false,
  };
}

/** Turns [patient number, time, type] rows into visits of the people in `ids`. */
const visitsFrom = (
  ids: string[],
  rows: [day: number, ...VisitSeed][],
  status: AppointmentStatus,
): Appointment[] =>
  rows.map(([day, patient, time, type]) =>
    makeVisit({ patientId: ids[patient % ids.length], day, time, type, status }),
  );
const todayRows = TODAY.map<[number, ...VisitSeed]>((row) => [0, ...row]);

const newPatientRequest = (): Appointment =>
  makeVisit({
    patientId: PATIENT_NEW,
    day: 3,
    time: '10:00 AM',
    type: 'Consultation',
    status: 'Requested',
    reason: 'Palpitations at night for two weeks',
  });

/** Past appointments with the doctors nobody can sign in as, so the platform totals are not only one doctor's. */
function otherDoctors(ids: string[]): Appointment[] {
  const doctors = ['doc-1', 'doc-3', 'doc-4', 'doc-5', 'doc-6'];
  return Array.from({ length: 45 }, (_, i) =>
    makeVisit({
      patientId: ids[60 + i * 3],
      doctorId: doctors[i % doctors.length],
      day: -2 - i * 2,
      time: formatTime(10 * 60 + (i % 6) * 30),
      type: TYPES[i % TYPES.length],
      status: i % 7 === 3 ? 'Rejected' : i % 9 === 5 ? 'Cancelled' : 'Completed',
    }),
  );
}

function createAppointments(seeds: PatientSeed[]): Appointment[] {
  const ids = seeds.map((seed) => seed.id);
  /** Gives every past visit of a day its own time. */
  const used = new Map<number, number>();
  const nextTime = (day: number): string => {
    const count = used.get(day) ?? 0;
    used.set(day, count + 1);
    return formatTime(9 * 60 + count * 30);
  };
  // Seven visits yesterday, then two a day: 35 past visits with 2 cancellations and 1 no-show.
  const past = Array.from({ length: 35 }, (_, i) => {
    const day = i < 7 ? 1 : 2 + Math.floor((i - 7) / 2);
    const status = i === 12 || i === 23 ? 'Cancelled' : i === 17 ? 'No-show' : 'Completed';
    const type = TYPES[i % TYPES.length];
    return makeVisit({ patientId: ids[14 + i], day: -day, time: nextTime(day), type, status });
  });
  // The accepted appointment that made each person a patient of Dr. Ahmed Khan.
  const first = seeds.map((seed, i) =>
    makeVisit({
      patientId: seed.id,
      day: -seed.firstVisitDaysAgo,
      time: nextTime(seed.firstVisitDaysAgo),
      type: TYPES[i % TYPES.length],
      status: 'Completed',
    }),
  );
  const sana = (patientId: string, day: number, time: string, status: AppointmentStatus) =>
    makeVisit({ patientId, doctorId: DOCTOR_SANA, day, time, type: 'Consultation', status });
  const arham = (id: string, doctorId: string, day: number, time: string, reason: string) =>
    makeVisit({
      id,
      patientId: PATIENT_ARHAM,
      doctorId,
      day,
      time,
      type: 'Consultation',
      reason,
      status: id === 'apt-4' ? 'Cancelled' : 'Confirmed',
    });
  return [
    arham('apt-2', 'doc-1', 4, '04:00 PM', 'Fever and sore throat'),
    arham('apt-1', DOCTOR_SANA, -8, '11:30 AM', 'Blood pressure check'),
    arham('apt-3', DOCTOR_SANA, -44, '10:00 AM', 'First heart checkup'),
    arham('apt-4', 'doc-4', -13, '10:00 AM', 'Skin rash on both arms'),
    ...visitsFrom(ids, todayRows, 'Confirmed'),
    ...visitsFrom(ids, COMING, 'Confirmed'),
    ...visitsFrom(ids, REQUESTS, 'Requested'),
    newPatientRequest(),
    ...past,
    ...first,
    sana(PATIENT_AYESHA, -30, '09:00 AM', 'Completed'),
    sana(ids[1], -26, '09:30 AM', 'Completed'),
    sana(ids[20], -19, '10:00 AM', 'Completed'),
    sana(ids[21], 5, '10:30 AM', 'Confirmed'),
    sana(ids[4], 6, '02:00 PM', 'Requested'),
    ...otherDoctors(ids),
  ];
}

/**
 * On a new day, adds that day's sample visits of Dr. Ahmed Khan (and new requests once the old ones
 * have passed), so a returning browser still has a schedule to show. Nothing that was saved changes.
 */
export function refreshSampleVisits(state: ClinicState): ClinicState {
  const today = todayKey();
  const doctor = state.doctors.find((item) => item.id === DOCTOR_AHMED);
  const ids = state.careNotes
    .filter((note) => note.doctorId === DOCTOR_AHMED && note.id === `care-${note.patientId}`)
    .map((note) => note.patientId);
  if (state.sampleDay === today || !doctor || ids.length < 13) return state;
  const visits = state.appointments.filter((visit) => visit.doctorId === DOCTOR_AHMED);
  const { vacation, unavailableOn } = doctor.schedule;
  const away =
    unavailableOn === today || (vacation.enabled && today >= vacation.from && today <= vacation.to);
  const added: Appointment[] = [];
  if (!away && !visits.some((visit) => visit.date === today)) {
    added.push(...visitsFrom(ids, todayRows, 'Confirmed'));
  }
  if (!away && !visits.some((visit) => visit.date > today && visit.status === 'Confirmed')) {
    added.push(...visitsFrom(ids, COMING, 'Confirmed'));
  }
  if (!away && !visits.some((visit) => visit.date > today && visit.status === 'Requested')) {
    added.push(...visitsFrom(ids, REQUESTS, 'Requested'));
  }
  const free = added.filter((visit) => !slotTaken(visits, visit.date, visit.time));
  return { ...state, sampleDay: today, appointments: [...free, ...state.appointments] };
}

/* ---- Activity and notifications ---- */

const hoursAgo = (hours: number): string => new Date(Date.now() - hours * 3600000).toISOString();

const activity = (
  id: string,
  kind: Activity['kind'],
  title: string,
  detail: string,
  hours: number,
): Activity => ({ id, doctorId: DOCTOR_AHMED, kind, title, detail, at: hoursAgo(hours) });
const notice = (id: string, topic: Notice['topic'], text: string, hours: number): Notice => ({
  id,
  userId: DOCTOR_AHMED,
  topic,
  text,
  createdAt: hoursAgo(hours),
  read: false,
});

export function createSampleClinic(): ClinicState {
  const seeds = createPatientSeeds();
  const records = createRecords(seeds);
  return withAdminData({
    sampleDay: todayKey(),
    doctors: createDoctors(),
    patients: [...OTHER_PEOPLE, ...seeds.map(toPatient)],
    appointments: createAppointments(seeds),
    records,
    shares: createShares(seeds, records),
    requests: [],
    history: SAMPLE_HISTORY.map<HistoryEntry>((entry) => ({ ...entry, patientId: PATIENT_ARHAM })),
    careNotes: createCareNotes(seeds),
    notices: [
      notice('dnote-2', 'record', 'Ayesha Khan shared medical records with you.', 2),
      notice('dnote-1', 'appointment', 'You have new appointment requests waiting for a reply.', 3),
    ],
    activity: [
      activity('act-1', 'access', 'Medical records shared', 'by Ayesha Khan', 2),
      activity('act-2', 'appointment', 'Appointment requested', 'by Usman Ali', 3),
      activity('act-3', 'appointment', 'Appointment requested', 'by Ali Haider', 4),
      activity('act-4', 'patient', 'New patient', 'Fatima Noor', 5),
    ],
  });
}

/** Month name and year for calendar headings. */
export const monthLabel = (key: string): string =>
  fromDateKey(key).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
