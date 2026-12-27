import FileField from './ui/FileField';
import type { IconName } from './ui/Icon';
import { DOCUMENTS, DOCUMENT_TYPES } from '../../config/doctorDocuments';
import type { DocumentValues } from '../../types/auth';
import type { DocumentKind } from '../../types/clinic';
import type { UseForm } from '../../hooks/useForm';

const TEXT: Record<DocumentKind, { hint: string; icon: IconName }> = {
  'CNIC front': { hint: 'Photo side of your CNIC', icon: 'idCard' },
  'CNIC back': { hint: 'Back side of your CNIC', icon: 'idCard' },
  'Medical license': { hint: 'Your valid PMDC license', icon: 'stethoscope' },
  'Degree certificate': { hint: 'MBBS or BDS degree', icon: 'cap' },
  'Specialization certificate': { hint: 'e.g. FCPS, MCPS or MRCP', icon: 'cap' },
  'Experience letter': { hint: 'Or hospital ID (optional)', icon: 'bag' },
};

interface DocumentFieldsProps<T extends DocumentValues> {
  form: UseForm<T>;
  kinds: DocumentKind[];
  required: DocumentKind[];
}

/** The upload boxes for these documents, in a fixed order. */
export default function DocumentFields<T extends DocumentValues>({ form, kinds, required }: DocumentFieldsProps<T>) {
  return (
    <div className="form__grid uploads">
      {DOCUMENTS.filter(({ kind }) => kinds.includes(kind)).map(({ kind, field }) => (
        <FileField
          key={kind} {...form.file(field as Extract<keyof T, string>)} {...TEXT[kind]} label={kind}
          required={required.includes(kind)} accept={DOCUMENT_TYPES.join(',')}
        />
      ))}
    </div>
  );
}
