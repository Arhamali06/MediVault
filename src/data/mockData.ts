export type FileType = 'PDF' | 'JPG' | 'PNG' | 'XLS';
export type RecordStatus = 'Processed' | 'Processing' | 'Failed' | 'Not Processed';

export interface MedicalRecord {
  id: string;
  title: string;
  provider: string;
  date: string;
  category: string;
  fileType: FileType;
  status: RecordStatus;
  summary: string;
  findings: string[];
  /** True when the patient uploaded a file for this record (see utils/fileStore.ts). */
  uploaded?: boolean;
}

export const CATEGORIES = [
  'Blood Tests',
  'Prescriptions',
  'Reports',
  'Discharge Summaries',
  'Other',
];

export const INITIAL_RECORDS: MedicalRecord[] = [
  {
    id: 'rec-1',
    title: 'Complete Blood Count',
    provider: 'Chughtai Lab',
    date: '12 Nov 2026',
    category: 'Blood Tests',
    fileType: 'PDF',
    status: 'Processed',
    summary: 'Sample record metadata only. No verified clinical findings are attached.',
    findings: [],
  },
  {
    id: 'rec-2',
    title: 'Chest X-ray',
    provider: 'Shifa Hospital',
    date: '28 Oct 2026',
    category: 'Reports',
    fileType: 'JPG',
    status: 'Processed',
    summary: 'Sample record metadata only. No verified clinical findings are attached.',
    findings: [],
  },
  {
    id: 'rec-3',
    title: 'Prescription, Dr. Ahmed',
    provider: 'City Clinic',
    date: '14 Oct 2026',
    category: 'Prescriptions',
    fileType: 'PNG',
    status: 'Not Processed',
    summary: 'Sample record metadata only. No verified clinical findings are attached.',
    findings: [],
  },
  {
    id: 'rec-4',
    title: 'Discharge Summary',
    provider: 'Shifa Hospital',
    date: '02 Sept 2026',
    category: 'Discharge Summaries',
    fileType: 'PDF',
    status: 'Not Processed',
    summary: 'Sample record metadata only. No verified clinical findings are attached.',
    findings: [],
  },
  {
    id: 'rec-5',
    title: 'MRI Report',
    provider: 'Aga Khan Lab',
    date: '03 Jul 2026',
    category: 'Reports',
    fileType: 'PDF',
    status: 'Processed',
    summary: 'Sample record metadata only. No verified clinical findings are attached.',
    findings: [],
  },
];

export interface ChatMessage {
  id: number;
  from: 'user' | 'bot';
  text: string;
  attachment?: { name: string; meta: string };
  source?: string;
}

export const INITIAL_CHAT: ChatMessage[] = [
  {
    id: 1,
    from: 'bot',
    text: 'The AI service is not connected yet. You can browse your record details here, but this assistant does not provide verified clinical findings.',
  },
];

export function getBotReply(text: string): string {
  return `I received your question about "${text}". The AI service is not configured, so I can't interpret medical information or provide a generated answer. Please consult a healthcare professional for advice.`;
}

export const STATUS_CLASS: Record<RecordStatus, string> = {
  Processed: 'p-ok',
  Processing: 'p-wa',
  Failed: 'p-er',
  'Not Processed': 'p-wa',
};
export const DOCTOR_NAMES = [
  'Dr. Sana Khan',
  'Dr. Usman Malik',
  'Dr. Ayesha Rauf',
  'Dr. Hamza Butt',
  'Dr. Nida Shah',
  'Dr. Faisal Ahmed',
];

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  hospital: string;
  experience: number;
  fee: number | null;
  availability: string;
  avatar: 'doctor1' | 'doctor2' | 'doctor3' | 'doctor4';
  rating: number;
}

export const DOCTORS: Doctor[] = [
  {
    id: 'doc-1',
    name: 'Dr. Usman Malik',
    specialty: 'General Physician',
    hospital: 'City Clinic, Gujrat',
    experience: 10,
    fee: 2000,
    availability: 'Today',
    avatar: 'doctor3',
    rating: 4.8,
  },
  {
    id: 'doc-2',
    name: 'Dr. Sana Khan',
    specialty: 'Cardiologist',
    hospital: 'Shifa Hospital, Lahore',
    experience: 8,
    fee: 3000,
    availability: 'Today',
    avatar: 'doctor2',
    rating: 4.9,
  },
  {
    id: 'doc-3',
    name: 'Dr. Hamza Butt',
    specialty: 'Orthopedic',
    hospital: 'Fatima Memorial, Lahore',
    experience: 12,
    fee: 3500,
    availability: 'Tomorrow',
    avatar: 'doctor1',
    rating: 4.7,
  },
  {
    id: 'doc-4',
    name: 'Dr. Ayesha Rauf',
    specialty: 'Dermatologist',
    hospital: 'Aga Khan Clinic, Karachi',
    experience: 9,
    fee: 2500,
    availability: 'Today',
    avatar: 'doctor4',
    rating: 4.8,
  },
  {
    id: 'doc-5',
    name: 'Dr. Nida Shah',
    specialty: 'Endocrinologist',
    hospital: 'Shifa Hospital, Lahore',
    experience: 11,
    fee: 2800,
    availability: 'In 2 Days',
    avatar: 'doctor3',
    rating: 4.6,
  },
  {
    id: 'doc-6',
    name: 'Dr. Faisal Ahmed',
    specialty: 'Neurologist',
    hospital: 'Jinnah Medical Centre, Karachi',
    experience: 13,
    fee: 4000,
    availability: 'Today',
    avatar: 'doctor1',
    rating: 4.7,
  },
];

export const MEDICAL_HISTORY = {
  diagnoses: [
    { id: 'dx-1', title: 'Viral infection', detail: 'Admitted and discharged, Sep 2026' },
    { id: 'dx-2', title: 'Seasonal allergic rhinitis', detail: 'Diagnosed 2025' },
    {
      id: 'dx-3',
      title: 'Borderline high cholesterol',
      detail: 'Monitored, last reviewed Nov 2026',
    },
  ],
  allergies: ['Penicillin', 'Peanuts'],
  currentMedications: [{ id: 'med-1', name: 'Vitamin D', detail: '1000 IU daily' }],
  pastMedications: [
    { id: 'med-2', name: 'Amoxicillin', detail: '2025' },
    { id: 'med-3', name: 'Ibuprofen', detail: '2024' },
  ],
  conditions: ['Seasonal allergies', 'Borderline cholesterol'],
};
