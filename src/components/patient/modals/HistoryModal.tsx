import { useState, type FormEvent } from 'react';
import { useApp } from '../../../context/AppStore';
import type { HistoryKind } from '../../../types/clinic';
import { Modal } from '../ui/Modal';

const FORMS: Record<HistoryKind, { noun: string; title: string; detail: string; hint: string }> = {
  diagnosis: {
    noun: 'diagnosis',
    title: 'Diagnosis',
    detail: 'Details (optional)',
    hint: 'Diagnosed 2025',
  },
  allergy: {
    noun: 'allergy',
    title: 'Allergy',
    detail: 'Reaction (optional)',
    hint: 'Skin rash',
  },
  'current-medication': {
    noun: 'current medication',
    title: 'Medication',
    detail: 'Dose and frequency (optional)',
    hint: '500 mg twice a day',
  },
  'past-medication': {
    noun: 'past medication',
    title: 'Medication',
    detail: 'Period or reason (optional)',
    hint: '2024, for an infection',
  },
};

/** Adds an entry to the medical history, or edits the one with `id`. */
export function HistoryModal({ kind, id }: { kind: HistoryKind; id?: string }) {
  const { history, saveHistoryEntry, closeModal, notify } = useApp();
  const entry = history.find((item) => item.id === id);
  const [title, setTitle] = useState(entry?.title ?? '');
  const [detail, setDetail] = useState(entry?.detail ?? '');
  const [error, setError] = useState('');
  const form = FORMS[kind];
  if (id && !entry) return null;

  const save = (event: FormEvent) => {
    event.preventDefault();
    const problem = saveHistoryEntry({ kind, title, detail }, id);
    if (problem) {
      setError(problem);
      return;
    }
    notify(id ? 'Entry updated.' : 'Entry added.');
    closeModal();
  };

  return (
    <Modal title={`${id ? 'Edit' : 'Add'} ${form.noun}`} onClose={closeModal}>
      <form onSubmit={save} onChange={() => setError('')} noValidate>
        <label className="m-field">
          {form.title}
          <input
            autoFocus
            maxLength={100}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label className="m-field">
          {form.detail}
          <input
            maxLength={200}
            placeholder={form.hint}
            value={detail}
            onChange={(event) => setDetail(event.target.value)}
          />
        </label>
        <p className="m-text">
          {entry?.verifiedBy
            ? 'A doctor verified this entry. After your change it will be shown as entered by you.'
            : 'This entry will be shown as entered by you. Only a doctor can verify it.'}
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="m-actions">
          <button type="button" className="m-btn" onClick={closeModal}>
            Cancel
          </button>
          <button type="submit" className="m-btn primary">
            {id ? 'Save changes' : 'Add'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
