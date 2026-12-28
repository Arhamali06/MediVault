import { useState } from 'react';
import { ChatInput, ChatMessages } from './ChatParts';
import { Icon } from '../../../components/patient/icons/Icon';
import { images } from '../../../assets';
import { useApp } from '../../../context/AppStore';

const HEALTH_TIPS = [
  { title: 'Stay hydrated!', text: 'Drink plenty of water for better overall health.' },
  { title: 'Keep moving', text: 'Regular walking helps you stay active and feel better.' },
  { title: 'Sleep well', text: 'A regular bedtime helps you get enough rest.' },
  { title: 'Eat a balanced diet', text: 'Include fruit and vegetables in your daily meals.' },
];

export default function AiAssistantPage() {
  const { profile, typing } = useApp();
  const [tip, setTip] = useState(0);
  return (
    <>
      <section className="g6">
        <div className="card chat">
          <div className="cb">
            <img src={images.robotFull} alt="" />
            <div className="bub">
              <b>Hello, {profile.displayName || profile.fullName}!</b>
              This assistant is not connected to an AI service yet and does not interpret your
              medical records.
            </div>
          </div>
          <ChatMessages />
          <ChatInput />
          <div className="chips2">
            <button disabled={typing} data-action="ask:Summarize my medical history">
              <Icon name="list" />
              Summarize my medical history
            </button>
            <button disabled={typing} data-action="ask:What do my reports mean?">
              <Icon name="help" />
              What do my reports mean?
            </button>
            <button disabled={typing} data-action="ask:Medicine reminders">
              <Icon name="pill" />
              Medicine reminders
            </button>
            <button disabled={typing} data-action="ask:Healthy diet tips">
              <Icon name="leaf" />
              Healthy diet tips
            </button>
          </div>
        </div>
        <div>
          <div className="card sq">
            <div className="h">
              <Icon name="bulb" style={{ color: 'var(--teal)' }} />
              <h3>Suggested Questions</h3>
            </div>
            <button disabled={typing} data-action="ask:Summarize my medical history">
              Summarize my medical history
              <Icon name="arr" />
            </button>
            <button disabled={typing} data-action="ask:What do my reports mean?">
              What do my reports mean?
              <Icon name="arr" />
            </button>
            <button disabled={typing} data-action="ask:Show my latest blood test report">
              Show my latest blood test report
              <Icon name="arr" />
            </button>
            <button disabled={typing} data-action="ask:What are the findings in my reports?">
              What are the findings in my reports?
              <Icon name="arr" />
            </button>
          </div>
          <div className="card ht">
            <div className="h" style={{ marginBottom: '12px' }}>
              <Icon name="leaf" />
              <h3 style={{ fontSize: '20px' }}>Health Tips</h3>
            </div>
            <div className="tip">
              <Icon name="bulb" />
              <div>
                <b>{HEALTH_TIPS[tip].title}</b>
                <small>{HEALTH_TIPS[tip].text}</small>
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
          <div className="ds">
            <Icon name="shk" />
            <div>
              <b>Your chat stays here</b>
              <small>Messages stay in this browser and are not sent to an AI service.</small>
            </div>
          </div>
        </div>
      </section>
      <p className="medical-disclaimer">
        Informational only — no AI service is connected, this assistant does not analyze your
        records, and it is not a substitute for advice from a qualified healthcare professional.
      </p>
    </>
  );
}
