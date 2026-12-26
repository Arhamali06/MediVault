import { useState, type FormEvent } from 'react';
import { useApp } from '../../../context/AppStore';
import { CATEGORIES } from '../../../data/mockData';
import { showMoment, todayKey } from '../../../utils/dates';
import { Dropdown } from '../ui/Dropdown';
import { Modal } from '../ui/Modal';

export function EditRecordModal({ id }: { id: string }) {
  const { records, updateRecord, openModal, closeModal, notify } = useApp();
  const record = records.find((item) => item.id === id);
  const [title, setTitle] = useState(record?.title ?? '');
  const [provider, setProvider] = useState(record?.provider ?? '');
  const [date, setDate] = useState(record?.recordDate ?? '');
  const [category, setCategory] = useState(record?.category ?? CATEGORIES[0]);
  const [description, setDescription] = useState(record?.description ?? '');
  const [error, setError] = useState('');
  if (!record) return null;

  const backToRecord = () => openModal({ kind: 'record', id });
  const save = (event: FormEvent) => {
    event.preventDefault();
    const problem = provider.trim()
      ? updateRecord(id, { title, provider, category, recordDate: date, description })
      : 'Enter a hospital or provider.';
    if (problem) {
      setError(problem);
      return;
    }
    notify('Record updated.');
    backToRecord();
  };

  return (
    <Modal title="Edit medical record" onClose={closeModal}>
      <form onSubmit={save} onChange={() => setError('')} noValidate>
        <label className="m-field">
          Title
          <input value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="m-field">
          Hospital or provider
          <input value={provider} onChange={(event) => setProvider(event.target.value)} />
        </label>
        <label className="m-field">
          Record date
          <input
            type="date"
            max={todayKey()}
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
        <div className="m-field">
          <span>Category</span>
          <Dropdown
            className="dropdown-modal"
            ariaLabel="Record category"
            value={category}
            options={CATEGORIES.map((item) => ({ label: item, value: item }))}
            onChange={setCategory}
          />
        </div>
        <label className="m-field">
          Description (optional)
          <textarea
            rows={3}
            maxLength={500}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <p className="m-meta">Uploaded: {showMoment(record.uploadedAt)} (cannot be changed)</p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="m-actions">
          <button type="button" className="m-btn" onClick={backToRecord}>
            Cancel
          </button>
          <button type="submit" className="m-btn primary">
            Save changes
          </button>
        </div>
      </form>
    </Modal>
  );
}
