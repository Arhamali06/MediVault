import type { AssistantMessage, DoctorPatient, PatientRecord } from '../types/doctor';
import type { IconName } from '../components/patient/icons/iconNames';

/** Prepared answers for the simulated assistant. No AI service is connected. */

export type Reply = Pick<AssistantMessage, 'text' | 'bullets' | 'closing' | 'fileName'>;

const ANSWERS: { match: RegExp; reply: Reply }[] = [
  {
    match: /heart disease/i,
    reply: {
      text: 'Common symptoms of heart disease include:',
      bullets: [
        'Chest pain, pressure or tightness',
        'Shortness of breath',
        'Unusual tiredness',
        'Irregular or fast heartbeat',
        'Swelling in the legs or ankles',
      ],
      closing: 'Sudden chest pain or breathlessness needs emergency care right away.',
    },
  },
  {
    match: /safe bp|normal bp|bp (range|level)|blood pressure (range|level)/i,
    reply: {
      text: 'General blood pressure categories for adults:',
      bullets: [
        'Normal: below 120/80 mmHg',
        'Elevated: 120–129 and below 80 mmHg',
        'High, stage 1: 130–139 or 80–89 mmHg',
        'High, stage 2: 140/90 mmHg or higher',
        'Crisis: above 180 and/or above 120 mmHg',
      ],
      closing: 'Targets differ per patient. Confirm with repeated readings before deciding.',
    },
  },
  {
    match: /lifestyle|heart health|healthy/i,
    reply: {
      text: 'Lifestyle advice that supports heart health:',
      bullets: [
        'At least 150 minutes of moderate exercise a week',
        'More vegetables, fruit and whole grains; less salt',
        'No smoking',
        'Seven to nine hours of sleep',
        'Regular blood pressure and cholesterol checks',
      ],
      closing: 'Adjust the advice to the patient’s condition and medication.',
    },
  },
  {
    match: /interaction/i,
    reply: {
      text: 'Interactions that are often checked in cardiology:',
      bullets: [
        'Warfarin with NSAIDs or aspirin: higher bleeding risk',
        'ACE inhibitors with potassium supplements: high potassium',
        'Some statins with clarithromycin or grapefruit: muscle damage',
        'Nitrates with sildenafil: dangerous drop in blood pressure',
      ],
      closing: 'This list is not complete. Check a drug reference before prescribing.',
    },
  },
  {
    match: /lab report|interpret/i,
    reply: {
      text: 'A simple way to read a lab report:',
      bullets: [
        'Check the patient name, date and whether the sample was fasting',
        'Compare each value with the range printed by that laboratory',
        'Look at the trend against earlier results',
        'Relate results to symptoms and medication',
      ],
      closing: 'Attach a report with the paperclip to see a sample summary.',
    },
  },
  {
    match: /specialist|refer/i,
    reply: {
      text: 'Consider referring to a specialist when:',
      bullets: [
        'Symptoms get worse or do not respond to treatment',
        'The diagnosis is uncertain',
        'Test results are clearly abnormal',
        'A procedure or advanced imaging may be needed',
      ],
      closing: 'Emergency symptoms should go straight to emergency care.',
    },
  },
  {
    match: /hypertension|high blood pressure/i,
    reply: {
      text: 'Hypertension (high blood pressure) can often have no symptoms, but common symptoms may include:',
      bullets: [
        'Headaches (especially in the back of the head)',
        'Dizziness or lightheadedness',
        'Blurred vision',
        'Chest discomfort',
        'Shortness of breath',
        'Nosebleeds',
      ],
      closing:
        'If you experience these symptoms regularly, please consult a doctor for proper evaluation and treatment.',
    },
  },
  {
    match: /cholesterol/i,
    reply: {
      text: 'Typical adult cholesterol targets:',
      bullets: [
        'Total cholesterol below 200 mg/dL',
        'LDL below 100 mg/dL (lower for high-risk patients)',
        'HDL 40 mg/dL or higher in men, 50 or higher in women',
        'Triglycerides below 150 mg/dL',
      ],
      closing: 'Set the target using the patient’s overall cardiovascular risk.',
    },
  },
  {
    match: /ecg/i,
    reply: {
      text: 'A systematic ECG reading covers:',
      bullets: ['Rate and rhythm', 'Axis', 'PR, QRS and QT intervals', 'ST segments and T waves'],
      closing: 'Always compare with an earlier ECG when there is one.',
    },
  },
];

export function answerFor(question: string, previous?: AssistantMessage): Reply {
  if (/summari[sz]e this/i.test(question)) {
    const points = previous?.bullets ?? [];
    return previous && points.length
      ? {
          text: `In short: ${previous.text}`,
          bullets: points.slice(0, 3),
          closing: previous.closing,
        }
      : { text: 'There is nothing to summarize yet. Ask a question or attach a report first.' };
  }
  return (
    ANSWERS.find((answer) => answer.match.test(question))?.reply ?? {
      text: 'This is a demo assistant with prepared answers, so it cannot answer that question yet. Try one of the suggested questions, or attach a report to see a sample summary.',
    }
  );
}

/** Built from the record itself, so the text always matches what the record says. */
export const summarizeRecord = (record: PatientRecord, patient: DoctorPatient): Reply => ({
  text: `Summary of ${record.title} for ${patient.name} (${patient.pid}): ${record.summary}`,
  bullets: record.findings,
  closing: `Known conditions: ${patient.conditions.join(', ') || 'none recorded'}. Please review the full record before making a decision.`,
  fileName: record.title,
});

/** Uploaded files are not read by anything yet, so the reply says clearly that it is an example. */
export const summarizeUpload = (fileName: string): Reply => ({
  text: 'Sample summary. No AI service is connected yet, so the contents of your file were not read. A real summary would look like this:',
  bullets: [
    'Report type: Complete blood count',
    'Key results: Hemoglobin 13.1 g/dL (normal), white blood cells normal',
    'Needs attention: Vitamin D 18 ng/mL (low)',
    'Suggested next step: Discuss a supplement and repeat the test in 8–12 weeks',
  ],
  closing: 'These values are examples and do not come from your file.',
  fileName,
});

export interface SuggestedQuestion {
  icon: IconName;
  text: string;
}

export const SUGGESTED_QUESTIONS: SuggestedQuestion[] = [
  { icon: 'steth', text: 'Common symptoms of heart disease?' },
  { icon: 'heart', text: 'Healthy lifestyle tips?' },
  { icon: 'pill', text: 'Drug interactions?' },
  { icon: 'drop', text: 'Normal BP range?' },
  { icon: 'file', text: 'Lab report interpretation?' },
  { icon: 'cal', text: 'When to see a specialist?' },
  { icon: 'pulse', text: 'How to read an ECG?' },
  { icon: 'flask', text: 'Cholesterol target levels?' },
];

export const FOLLOW_UPS: SuggestedQuestion[] = [
  { icon: 'file', text: 'Summarize this information' },
  { icon: 'heart', text: 'What are safe BP levels?' },
  { icon: 'bulb', text: 'Lifestyle tips for heart health' },
];

export const HEALTH_TIPS = [
  {
    title: 'Stay active!',
    text: 'Regular exercise helps maintain healthy blood pressure and supports heart health.',
  },
  { title: 'Cut down on salt', text: 'Less than 5 g of salt a day helps to lower blood pressure.' },
  { title: 'Sleep well', text: 'Seven to nine hours of sleep supports a healthy heart.' },
  { title: 'Check regularly', text: 'Regular blood pressure checks find problems early.' },
];
