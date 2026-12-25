import { useEffect, useRef, useState, type FormEvent } from 'react';
import { images } from '../../../assets';
import { Icon } from '../../../components/patient/icons/Icon';
import { useApp } from '../../../context/AppStore';
import { getInitials } from '../../../utils/initials';

function PdfBadge() {
  return (
    <svg width="38" height="44" viewBox="0 0 38 44" aria-hidden="true">
      <path
        d="M6 2h18l10 10v28a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"
        fill="#fdeceb"
        stroke="#e5484d"
        strokeOpacity=".4"
      />
      <rect x="1" y="22" width="26" height="14" rx="3" fill="#e5484d" />
      <text x="14" y="32.5" fontSize="8.5" fontWeight="700" fill="#fff" textAnchor="middle">
        PDF
      </text>
    </svg>
  );
}

export function ChatMessages() {
  const { messages, typing, records, profile } = useApp();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [messages, typing]);

  const avatar = (
    <div className="bav">
      <img src={images.robotHead} alt="" />
    </div>
  );
  return (
    <div className="msgs">
      {messages.map((m) =>
        m.from === 'user' ? (
          <div className="um" key={m.id}>
            <span>{m.text}</span>
            <div className="av">{getInitials(profile.fullName)}</div>
          </div>
        ) : (
          <div className="bm2" key={m.id}>
            {avatar}
            <div className="bt">
              {m.text}
              {m.attachment && (
                <div className="fc">
                  <PdfBadge />
                  <div>
                    <b>{m.attachment.name}</b>
                    <small>{m.attachment.meta}</small>
                  </div>
                  {(() => {
                    const title = m.attachment?.name.replace(/\.[^.]+$/, '').toLowerCase();
                    const record = records.find((item) => item.title.toLowerCase() === title);
                    return record ? (
                      <button
                        className="vd action-button"
                        type="button"
                        data-action="view-record"
                        data-record-id={record.id}
                      >
                        <Icon name="eye" />
                        View Report
                      </button>
                    ) : (
                      <small>Source record is not available.</small>
                    );
                  })()}
                </div>
              )}
              {m.source && (
                <>
                  <br />
                  <span className="srcc">
                    <Icon name="okc" />
                    Source: {m.source}
                  </span>
                </>
              )}
            </div>
          </div>
        ),
      )}
      {typing && (
        <div className="bm2">
          {avatar}
          <div className="dots3" aria-label="Assistant is typing">
            <i />
            <i />
            <i />
          </div>
        </div>
      )}
      <div ref={end} />
    </div>
  );
}

export function ChatInput() {
  const { sendMessage, typing } = useApp();
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    // Keeps the text when nothing was sent (for example while a reply is on its way).
    if (sendMessage(value)) setValue('');
  };
  return (
    <form className="inp" onSubmit={submit}>
      <label>
        <input
          ref={inputRef}
          aria-label="Ask the assistant"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ask a question about your records..."
        />
      </label>
      <button type="submit" aria-label="Send" disabled={typing}>
        <Icon name="arr" />
      </button>
    </form>
  );
}
