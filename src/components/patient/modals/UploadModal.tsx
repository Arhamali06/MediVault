import { useCallback, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { useApp, type UploadDraft } from '../../../context/AppStore';
import { CATEGORIES } from '../../../data/mockData';
import { showDay, todayKey } from '../../../utils/dates';
import { Icon } from '../icons/Icon';
import { Dropdown } from '../ui/Dropdown';
import { Modal } from '../ui/Modal';

type Draft = UploadDraft & { key: number };
let nextKey = 1;

const toDraft = (file: File, category = CATEGORIES[0]): Draft => ({
  key: nextKey++,
  file,
  title: file.name.replace(/\.[^.]+$/, ''),
  category,
  recordDate: '',
  description: '',
});

/** Every file becomes one record with its own title, category, date and description. */
export function UploadModal({
  initialFiles = [],
  answering,
}: {
  initialFiles?: File[];
  /** Opened while answering a record request: closing goes back to it. */
  answering?: { requestId: string; selected: string[] };
}) {
  const { addRecords, requests, openModal, closeModal: close, notify } = useApp();
  const request = requests.find((item) => item.id === answering?.requestId);
  const closeModal = useCallback(() => {
    if (answering) openModal({ kind: 'share', ...answering });
    else close();
  }, [answering, openModal, close]);
  const input = useRef<HTMLInputElement>(null);
  const [drafts, setDrafts] = useState<Draft[]>(() => initialFiles.map((file) => toDraft(file)));
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const add = (list: FileList | null) => {
    if (!list) return;
    const added = Array.from(list).map((file) => toDraft(file, request?.categories[0]));
    setDrafts((current) => [...current, ...added]);
    setErrors([]);
  };
  const change = (key: number, changes: Partial<UploadDraft>) => {
    setErrors([]);
    setDrafts((current) =>
      current.map((draft) => (draft.key === key ? { ...draft, ...changes } : draft)),
    );
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    add(event.dataTransfer.files);
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !drafts.length) return;
    setBusy(true);
    const result = await addRecords(drafts);
    setBusy(false);
    setErrors(result.errors);
    if (!result.added) return;
    notify(`${result.added} file${result.added === 1 ? '' : 's'} added to your records.`);
    if (result.temporary) {
      notify('This browser could not store the file permanently. It will be gone after a refresh.');
    }
    if (!result.errors.length) closeModal();
    else
      setDrafts((current) =>
        current.filter(({ file }) =>
          result.errors.some((error) => error.startsWith(`${file.name}:`)),
        ),
      );
  };

  return (
    <Modal title="Upload medical record" onClose={closeModal}>
      <p className="m-text">Files stay in this browser until secure cloud storage is connected.</p>
      <form onSubmit={submit} noValidate>
        <div
          className={dragging ? 'dropzone drag' : 'dropzone'}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <Icon name="up" />
          <p>Drag and drop files here, or</p>
          <button type="button" className="m-btn primary" onClick={() => input.current?.click()}>
            Choose files
          </button>
          <small>PDF, JPG, PNG • Maximum 10 MB per file</small>
          <input
            ref={input}
            type="file"
            multiple
            hidden
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(event) => {
              add(event.target.files);
              event.target.value = '';
            }}
          />
        </div>
        {drafts.map((draft) => (
          <fieldset className="upload-item" key={draft.key}>
            <legend>
              {draft.file.name} <small>({(draft.file.size / 1024).toFixed(0)} KB)</small>
            </legend>
            <button
              type="button"
              className="upload-remove"
              aria-label={`Remove ${draft.file.name}`}
              onClick={() =>
                setDrafts((current) => current.filter((item) => item.key !== draft.key))
              }
            >
              <Icon name="close" />
            </button>
            <label className="m-field">
              Title (required)
              <input
                value={draft.title}
                onChange={(event) => change(draft.key, { title: event.target.value })}
              />
            </label>
            <div className="m-field">
              <span>Category (required)</span>
              <Dropdown
                className="dropdown-modal"
                ariaLabel={`Category of ${draft.file.name}`}
                value={draft.category}
                options={CATEGORIES.map((item) => ({ label: item, value: item }))}
                onChange={(category) => change(draft.key, { category })}
              />
            </div>
            <label className="m-field">
              Record date (required)
              <input
                type="date"
                max={todayKey()}
                value={draft.recordDate}
                onChange={(event) => change(draft.key, { recordDate: event.target.value })}
              />
              <small>The date on the document, not the day you upload it.</small>
            </label>
            <label className="m-field">
              Description (optional)
              <textarea
                rows={2}
                maxLength={500}
                value={draft.description}
                onChange={(event) => change(draft.key, { description: event.target.value })}
              />
            </label>
          </fieldset>
        ))}
        {drafts.length > 0 && (
          <p className="m-text">Upload date: {showDay(todayKey())} (added automatically)</p>
        )}
        {errors.length > 0 && (
          <ul className="form-errors" role="alert">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        )}
        <div className="m-actions">
          <button type="button" className="m-btn" onClick={closeModal}>
            Cancel
          </button>
          <button type="submit" className="m-btn primary" disabled={!drafts.length || busy}>
            {busy ? 'Adding...' : 'Upload'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
