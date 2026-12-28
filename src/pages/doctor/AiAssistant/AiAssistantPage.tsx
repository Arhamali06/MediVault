import { useSearchParams } from 'react-router-dom';
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import { images } from '../../../assets';
import { doctorImages } from '../../../assets/doctor';
import { DoctorPhoto } from '../../../components/doctor/ui/Avatars';
import { Banner, CardHead } from '../../../components/doctor/ui/Bits';
import { Icon } from '../../../components/patient/icons/Icon';
import { useDoctor } from '../../../context/DoctorStore';
import {
  FOLLOW_UPS,
  HEALTH_TIPS,
  SUGGESTED_QUESTIONS,
  type SuggestedQuestion,
} from '../../../data/doctorAssistant';
import type { AssistantMessage } from '../../../types/doctor';
import { ReportSummarizer } from './ReportSummarizer';

const ACCEPTED = ['pdf', 'jpg', 'jpeg', 'png'];
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const PREVIEW_QUESTIONS = 6;

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

function Message({ item }: { item: AssistantMessage }) {
  const own = item.from === 'doctor';
  return (
    <div className={own ? 'd-msg own' : 'd-msg'}>
      {own ? <DoctorPhoto size={48} /> : <img className="d-bot" src={images.robotHead} alt="" />}
      <div className="d-bubble">
        {own && item.fileName && (
          <span className="d-file">
            <Icon name="file" /> {item.fileName}
          </span>
        )}
        <p>{item.text}</p>
        {item.bullets && (
          <ul>
            {item.bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
        )}
        {item.closing && <p>{item.closing}</p>}
        <time>
          {timeOf(item.at)} {own && <Icon name="check" />}
        </time>
      </div>
    </div>
  );
}

export default function AiAssistantPage() {
  const reportLink = useSearchParams()[0].get('reports');
  const { messages, typing, ask, clearChat, openModal, notify } = useDoctor();
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [allQuestions, setAllQuestions] = useState(false);
  const [tip, setTip] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [messages, typing]);

  const choose = (next: File | undefined) => {
    if (!next) return;
    const extension = next.name.split('.').pop()?.toLowerCase() ?? '';
    const problem = !ACCEPTED.includes(extension)
      ? 'Use a PDF, JPG, or PNG file.'
      : next.size === 0
        ? 'This file is empty.'
        : next.size > MAX_FILE_SIZE
          ? 'The maximum file size is 10 MB.'
          : '';
    setError(problem);
    setFile(problem ? null : next);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    // Keeps the text when nothing was sent (for example while a reply is on its way).
    if (!ask(text, file?.name)) return;
    setText('');
    setFile(null);
    setError('');
  };
  const questionButton = (question: SuggestedQuestion) => (
    <button key={question.text} type="button" disabled={typing} onClick={() => ask(question.text)}>
      <Icon name={question.icon} />
      <span>{question.text}</span>
    </button>
  );

  return (
    <>
      <Banner
        heading
        icon={<img className="d-hero-bot" src={images.robotFull} alt="" />}
        title="AI Medical Assistant"
        text="Get instant answers to medical questions and patient-related queries."
      />
      <ReportSummarizer key={reportLink} />
      <section className="d-side-grid wide-side">
        <div
          className={dragging ? 'card d-chat drag' : 'card d-chat'}
          onDragOver={(event: DragEvent) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(event: DragEvent<HTMLDivElement>) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null))
              setDragging(false);
          }}
          onDrop={(event: DragEvent) => {
            event.preventDefault();
            setDragging(false);
            choose(event.dataTransfer.files[0]);
          }}
        >
          <div className="d-chat-head">
            <img className="d-bot" src={images.robotHead} alt="" />
            <div>
              <h2>
                MediVault AI Assistant <Icon name="seal" />
              </h2>
              <small>Demo with prepared answers. No AI service is connected.</small>
            </div>
            <button
              type="button"
              className="va"
              disabled={!messages.length}
              onClick={() =>
                openModal({
                  kind: 'confirm',
                  title: 'Clear this chat?',
                  message: 'All messages will be removed from this browser.',
                  confirmLabel: 'Clear chat',
                  danger: true,
                  onConfirm: () => {
                    clearChat();
                    notify('Chat cleared.');
                  },
                })
              }
            >
              <Icon name="trash" /> Clear Chat
            </button>
          </div>

          <div className="d-msgs" ref={list} aria-live="polite">
            {messages.map((item) => (
              <Message key={item.id} item={item} />
            ))}
            {!messages.length && !typing && (
              <button type="button" className="d-drop" onClick={() => picker.current?.click()}>
                <img src={doctorImages.reportLaptop} alt="" />
                <b>Upload your own file for a sample summary</b>
                <span>Drop a file here or click to choose. PDF, JPG or PNG, up to 10 MB.</span>
                <span>You can also ask a question below.</span>
              </button>
            )}
            {typing && (
              <div className="d-msg" role="status" aria-label="The assistant is typing">
                <img className="d-bot" src={images.robotHead} alt="" />
                <div className="dots3">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            )}
          </div>

          <div className="d-followups">{FOLLOW_UPS.map(questionButton)}</div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {file && (
            <p className="d-attached">
              <Icon name="file" /> <span>{file.name}</span>
              <button type="button" aria-label="Remove file" onClick={() => setFile(null)}>
                <Icon name="close" />
              </button>
            </p>
          )}
          <form className="d-ask" onSubmit={submit}>
            <button
              type="button"
              className="d-clip"
              aria-label="Attach a report"
              onClick={() => picker.current?.click()}
            >
              <Icon name="clip" />
            </button>
            <input
              ref={picker}
              type="file"
              hidden
              accept=".pdf,.jpg,.jpeg,.png"
              aria-label="Report file"
              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                choose(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
            <input
              aria-label="Ask your medical question"
              placeholder={
                file ? 'Add a note, or send to summarize...' : 'Ask your medical question...'
              }
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <button
              type="submit"
              className="d-send"
              aria-label="Send"
              disabled={typing || (!text.trim() && !file)}
            >
              <Icon name="send" />
            </button>
          </form>
        </div>

        <div className="col">
          <div className="card d-pad">
            <CardHead icon="bolt" title="Suggested Questions">
              <button
                type="button"
                className="d-link"
                onClick={() => setAllQuestions(!allQuestions)}
              >
                {allQuestions ? 'Show less' : 'View All'} <Icon name="arr" />
              </button>
            </CardHead>
            <div className="d-questions">
              {SUGGESTED_QUESTIONS.slice(0, allQuestions ? undefined : PREVIEW_QUESTIONS).map(
                questionButton,
              )}
            </div>
          </div>
          <div className="card d-pad">
            <CardHead icon="leaf" title="Health Tips">
              <button type="button" className="d-link" onClick={() => openModal({ kind: 'tips' })}>
                View All <Icon name="arr" />
              </button>
            </CardHead>
            <div className="d-tip">
              <Icon name="bulb" />
              <div>
                <b>{HEALTH_TIPS[tip].title}</b>
                <p>{HEALTH_TIPS[tip].text}</p>
              </div>
            </div>
            <div className="dts">
              {HEALTH_TIPS.map((item, index) => (
                <button
                  key={item.title}
                  type="button"
                  aria-label={`Show health tip ${index + 1}: ${item.title}`}
                  aria-pressed={index === tip}
                  onClick={() => setTip(index)}
                />
              ))}
            </div>
          </div>
          <div className="ds d-secure">
            <Icon name="shk" />
            <div>
              <b>Your chat stays here</b>
              <small>Messages stay in this browser and are not sent anywhere.</small>
            </div>
            <svg
              viewBox="0 0 160 36"
              fill="none"
              stroke="#4fd1b3"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M0 22h55l6-10 7 20 7-26 6 16h78" />
            </svg>
          </div>
        </div>
      </section>
    </>
  );
}
