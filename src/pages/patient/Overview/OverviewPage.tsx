import { useNavigate } from 'react-router-dom';
import { useApp } from '../../../context/AppStore';
import { STATUS_CLASS } from '../../../data/mockData';
import { Icon } from '../../../components/patient/icons/Icon';
import { images } from '../../../assets';
import { PATIENT_ROUTES } from '../../../routes/paths';

export default function OverviewPage() {
  const { records, appointments, shares, profile, doctors, openModal } = useApp();
  const navigate = useNavigate();
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = appointments.filter(
    (appointment) => appointment.status === 'Confirmed' && appointment.date >= today,
  );
  const previous = appointments.filter(
    (appointment) => appointment.status === 'Confirmed' && appointment.date < today,
  );
  const activeShares = shares.filter(
    (share) => share.status === 'Active' && share.expiresAt >= today,
  );
  const completedProfileFields = [
    profile.fullName,
    profile.email,
    profile.phone,
    profile.dateOfBirth,
    profile.gender,
    profile.bloodGroup,
    profile.address,
  ].filter(Boolean).length;
  const profileCompletion = Math.round((completedProfileFields / 7) * 100);
  return (
    <>
      <section className="hero">
        <div className="ava">
          <Icon name="person" />
          <s>
            <Icon name="check" />
          </s>
        </div>
        <div>
          <h2>Welcome, {profile.displayName || profile.fullName} 👋</h2>
          <p>Welcome back! Here's your health summary at a glance.</p>
        </div>
        <div className="pc">
          <div className="r">
            <span>Profile completion</span>
            <strong>{profileCompletion}%</strong>
          </div>
          <div className="bar">
            <i style={{ width: `${profileCompletion}%` }}></i>
          </div>
          <button onClick={() => navigate(PATIENT_ROUTES.settings)}>
            Complete Profile <Icon name="arr" style={{ width: '14px', height: '14px' }} />
          </button>
        </div>
      </section>

      <section className="stats">
        <div className="card stat">
          <div className="ic">
            <Icon name="file" />
          </div>
          <div>
            <small>Total Medical Records</small>
            <div className="n">
              <b>{records.length}</b>
            </div>
          </div>
          <svg className="sp" viewBox="0 0 110 40" fill="none" stroke="#2aa78f" strokeWidth="1.6">
            <path d="M0 34C15 34 20 26 32 28S50 36 62 24 85 12 110 10" />
          </svg>
        </div>
        <div className="card stat">
          <div className="ic o">
            <Icon name="cal" />
          </div>
          <div>
            <small>Upcoming Appointments</small>
            <div className="n">
              <b>{upcoming.length}</b>
            </div>
          </div>
          <svg className="sp" viewBox="0 0 110 40" fill="none" stroke="#f3b25a" strokeWidth="1.6">
            <path d="M0 36C20 36 30 30 45 32S65 36 80 24 100 18 110 18" />
          </svg>
        </div>
        <div className="card stat">
          <div className="ic">
            <Icon name="steth" />
          </div>
          <div>
            <small>Previous Consultations</small>
            <div className="n">
              <b>{previous.length}</b>
            </div>
          </div>
          <svg className="sp" viewBox="0 0 110 40" fill="none" stroke="#2aa78f" strokeWidth="1.6">
            <path d="M0 34C15 34 20 26 32 28S50 36 62 24 85 12 110 10" />
          </svg>
        </div>
        <div className="card stat">
          <div className="ic r">
            <Icon name="share" />
          </div>
          <div>
            <small>Shared Records</small>
            <div className="n">
              <b>{activeShares.length}</b>
            </div>
          </div>
          <svg className="sp" viewBox="0 0 110 40" fill="none" stroke="#ef7b86" strokeWidth="1.6">
            <path d="M0 36C20 36 30 30 45 32S65 36 80 26 100 18 110 14" />
          </svg>
        </div>
      </section>

      <section className="grid">
        <div className="card rec">
          <div className="h">
            <Icon name="folder" />
            <h3>Recent Medical Records</h3>
            <button className="va" onClick={() => navigate(PATIENT_ROUTES.records)}>
              View All <Icon name="arr" style={{ width: '14px', height: '14px' }} />
            </button>
          </div>
          {records.slice(0, 4).map((record) => (
            <div className="row" key={record.id}>
              <div className="ic">
                <Icon name="file" />
              </div>
              <div className="t">
                <b>{record.title}</b>
                <small>
                  {record.provider} • {record.date}
                </small>
              </div>
              <span className={`pill ${STATUS_CLASS[record.status]}`}>{record.status}</span>
              <button
                className="vb"
                type="button"
                onClick={() => openModal({ kind: 'record', id: record.id })}
              >
                View
              </button>
              <button
                className="dots"
                type="button"
                aria-label={`More actions for ${record.title}`}
                onClick={() => openModal({ kind: 'record', id: record.id })}
              >
                ⋮
              </button>
            </div>
          ))}
        </div>
        <div className="col">
          <div className="card appt">
            <div className="h">
              <Icon name="cal" />
              <h3>Upcoming Appointments</h3>
              <button className="va" onClick={() => navigate(PATIENT_ROUTES.appointments)}>
                View All <Icon name="arr" style={{ width: '14px', height: '14px' }} />
              </button>
            </div>
            {upcoming.slice(0, 3).map((appointment) => {
              const doctor = doctors.find((item) => item.id === appointment.doctorId);
              return (
                <button
                  className="ap appointment-overview"
                  key={appointment.id}
                  onClick={() =>
                    navigate(`${PATIENT_ROUTES.appointments}?appointment=${encodeURIComponent(appointment.id)}`)
                  }
                >
                  <img src={doctor ? images[doctor.avatar] : images.doctor1} alt="" />
                  <span className="d">
                    <b>{appointment.doctorName}</b>
                    <small>{appointment.specialty}</small>
                  </span>
                  <span className="m">
                    <Icon name="cal" />
                    {new Date(`${appointment.date}T00:00:00`).toLocaleDateString()}
                  </span>
                  <span className="m">
                    <Icon name="clock" />
                    {appointment.time}
                  </span>
                  <span className="tag">{appointment.status}</span>
                </button>
              );
            })}
            {!upcoming.length && (
              <p className="empty">No upcoming appointments. Book one when you are ready.</p>
            )}
          </div>
          <div className="card qa">
            <div className="h">
              <Icon name="bolt" />
              <h3 style={{ fontSize: '16px' }}>Quick Actions</h3>
            </div>
            <div className="qg">
              <button onClick={() => openModal({ kind: 'upload' })}>
                <Icon name="up" />
                Upload Medical Record
              </button>
              <button onClick={() => navigate(PATIENT_ROUTES.doctors)}>
                <Icon name="search" />
                Find a Doctor
              </button>
              <button onClick={() => navigate(`${PATIENT_ROUTES.appointments}?booking=1`)}>
                <Icon name="cal" />
                Book Appointment
              </button>
              <button onClick={() => navigate(PATIENT_ROUTES.assistant)}>
                <Icon name="chat" />
                Ask AI Assistant
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="ai">
        <img src={images.robotHead} alt="" />
        <div className="t">
          <b>AI Medical Assistant</b>
          <p>
            Ask questions about your medical history, get insights from your records, or learn more
            about your health.
          </p>
        </div>
        <svg className="ecg" viewBox="0 0 340 52" fill="none" stroke="#5cc7b1" strokeWidth="2">
          <path d="M0 28h190l8-14 8 34 9-44 9 38 7-12h109" />
        </svg>
        <button onClick={() => navigate(PATIENT_ROUTES.assistant)}>
          Start Chat <Icon name="arr" style={{ width: '15px', height: '15px' }} />
        </button>
      </section>
    </>
  );
}
