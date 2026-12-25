import { useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const COPY = {
  terms: {
    title: 'Terms and Conditions',
    body: 'Placeholder text. Replace this with MediVault’s final Terms and Conditions before launch.',
  },
  privacy: {
    title: 'Privacy Policy',
    body: 'Placeholder text. Replace this with MediVault’s final Privacy Policy before launch.',
  },
} as const;

/**
 * A link-styled button that opens the legal text in a native modal dialog. The dialog is rendered
 * in <body>: inside the consent checkbox's <label>, clicking its text would tick the checkbox.
 */
export default function LegalLink({ kind, children }: { kind: keyof typeof COPY; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { title, body } = COPY[kind];
  return (
    <>
      <button type="button" className="link-btn" onClick={() => ref.current?.showModal()}>{children}</button>
      {createPortal(
        <dialog ref={ref} className="legal" aria-label={title}>
          <h3>{title}</h3>
          <p>{body}</p>
          <button type="button" className="mv-btn mv-btn--small" onClick={() => ref.current?.close()}>Close</button>
        </dialog>,
        document.body,
      )}
    </>
  );
}
