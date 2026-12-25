import { useState, type FormEvent } from 'react';
import { useApp } from '../../../context/AppStore';
import { CATEGORIES } from '../../../data/mockData';
import { formatRecordDate, fromDateKey, recordDateKey, todayKey } from '../../../utils/dates';
import { Dropdown } from '../ui/Dropdown';
import { Modal } from '../ui/Modal';

export function EditRecordModal({ id }: { id: string }) {
  const { records, updateRecord, openModal, closeModal, notify } = useApp();
  const record = records.find((item) => item.id === id);
  const [title, setTitle] = useState(record?.title ?? '');
  const [provider, setProvider] = useState(record?.provider ?? '');
  const [date, setDate] = useState(record ? recordDateKey(record.date) : '');
  const [category, setCategory] = useState(record?.category ?? CATEGORIES[0]);
  const [error, setError] = useState('');
  if (!record) return null;

  const backToRecord = () => openModal({ kind: 'record', id });
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !provider.trim()) {
      setError('Enter a title and a hospital or provider.');
      return;
    }
    if (!date || date > todayKey()) {
      setError('Choose a record date that is not in the future.');
      return;
    }
    updateRecord(id, {
      title: title.trim(),
      provider: provider.trim(),
      date: formatRecordDate(fromDateKey(date)),
      category,
    });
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
          Date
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
