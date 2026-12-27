import { useEffect, useState } from 'react';
import Icon, { type IconName } from './Icon';
import { cx } from '../../../utils/classNames';

interface FileFieldProps {
  id: string;
  label: string;
  /** What the document should show. */
  hint: string;
  icon: IconName;
  accept: string;
  required?: boolean;
  file: File | null;
  error?: string;
  onPick: (file: File | null) => void;
}

const sizeOf = (bytes: number): string =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** One document: an empty box to click or drop a file on, or the chosen file with a preview. */
export default function FileField({ id, label, hint, icon, accept, required, file, error, onPick }: FileFieldProps) {
  const [url, setUrl] = useState('');
  const [over, setOver] = useState(false);
  const canPreview = file !== null && accept.split(',').includes(file.type);

  useEffect(() => {
    if (!file || !canPreview) return;
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => { URL.revokeObjectURL(next); setUrl(''); };
  }, [file, canPreview]);

  return (
    <div
      className={cx('upload', file && 'has-file', over && 'is-over', error && 'is-invalid')}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files[0]) onPick(e.dataTransfer.files[0]); }}
    >
      <div className="upload__row">
        <label className="upload__pick" htmlFor={id}>
          <input
            id={id} type="file" className="upload__input" accept={accept} aria-required={required} aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(e) => { const next = e.target.files?.[0]; if (next) onPick(next); e.target.value = ''; }}
          />
          <span className="upload__thumb">
            {url && file?.type.startsWith('image/') ? <img src={url} alt="" /> : <Icon name={file ? 'file' : icon} size={20} />}
          </span>
          <span className="upload__text">
            <strong>{label}{required && <span className="field__req" aria-hidden="true">*</span>}</strong>
            <small>{file ? `${file.name} · ${sizeOf(file.size)}` : hint}</small>
          </span>
          {!file && <Icon name="upload" size={18} className="upload__arrow" />}
        </label>
        {file && (
          <>
            {url && <a className="upload__tool" href={url} target="_blank" rel="noreferrer" aria-label={`View ${label}`}><Icon name="eye" size={18} /></a>}
            <button type="button" className="upload__tool" aria-label={`Remove ${label}`} onClick={() => onPick(null)}><Icon name="close" size={18} /></button>
          </>
        )}
      </div>
      {error && <p id={`${id}-error`} className="field__error">{error}</p>}
    </div>
  );
}
