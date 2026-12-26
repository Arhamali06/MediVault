import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../../../components/patient/icons/Icon';
import { Dropdown } from '../../../components/patient/ui/Dropdown';
import { VerificationBadge } from '../../../components/patient/ui/VerificationBadge';
import { useApp } from '../../../context/AppStore';
import './FindDoctorsPage.css';
import { PATIENT_ROUTES } from '../../../routes/paths';
import { doctorPhoto } from '../../../utils/doctorPhoto';

export default function FindDoctorsPage() {
  const {
    doctors: everyone,
    savedDoctorIds: saved,
    toggleSavedDoctor,
    openModal,
    notify,
  } = useApp();
  const doctors = useMemo(() => everyone.filter((doctor) => doctor.listed), [everyone]);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [specialty, setSpecialty] = useState('All Specializations');
  const [hospital, setHospital] = useState('Any Hospital');
  const [availability, setAvailability] = useState('Any Availability');
  const [sort, setSort] = useState('rating');

  useEffect(() => {
    setQuery(params.get('q') ?? '');
  }, [params]);
  const specialties = [...new Set(doctors.map((doctor) => doctor.specialty))];
  const hospitals = [...new Set(doctors.map((doctor) => doctor.hospital))];
  const shown = useMemo(() => {
    const term = query.trim().toLowerCase();
    return doctors
      .filter(
        (doctor) =>
          !term ||
          `${doctor.name} ${doctor.specialty} ${doctor.hospital} ${doctor.qualifications}`
            .toLowerCase()
            .includes(term),
      )
      .filter((doctor) => specialty === 'All Specializations' || doctor.specialty === specialty)
      .filter((doctor) => hospital === 'Any Hospital' || doctor.hospital === hospital)
      .filter(
        (doctor) => availability === 'Any Availability' || doctor.availability === availability,
      )
      .sort((a, b) =>
        sort === 'fee'
          ? (a.fee ?? Number.POSITIVE_INFINITY) - (b.fee ?? Number.POSITIVE_INFINITY)
          : b.rating - a.rating,
      );
  }, [doctors, query, specialty, hospital, availability, sort]);

  const updateQuery = (value: string) => {
    setQuery(value);
    if (value) setParams({ q: value }, { replace: true });
    else setParams({}, { replace: true });
  };
  const clearFilters = () => {
    setQuery('');
    setSpecialty('All Specializations');
    setHospital('Any Hospital');
    setAvailability('Any Availability');
    setSort('rating');
    setParams({}, { replace: true });
  };

  return (
    <>
      <section
        className="hero fd"
        style={{ background: 'linear-gradient(90deg, var(--tint2), var(--mint2))' }}
      >
        <div className="ci">
          <Icon name="cald" />
        </div>
        <div>
          <b>Your Health, Our Priority</b>
          <p>Browse doctors, compare their qualifications and request an appointment.</p>
        </div>
      </section>
      <section className="fb doctor-filters">
        <label className="fi">
          <Icon name="search" />
          <input
            aria-label="Search by name, specialization, or hospital"
            placeholder="Search by name, specialization, or hospital..."
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
          />
        </label>
        <div className="fi">
          <Icon name="steth" />
          <Dropdown
            className="doctor-filter-dropdown"
            ariaLabel="Specialization"
            value={specialty}
            options={[
              { label: 'All Specializations', value: 'All Specializations' },
              ...specialties.map((item) => ({ label: item, value: item })),
            ]}
            onChange={setSpecialty}
          />
        </div>
        <div className="fi">
          <Icon name="pin" />
          <Dropdown
            className="doctor-filter-dropdown"
            ariaLabel="Hospital or clinic"
            value={hospital}
            options={[
              { label: 'Any Hospital', value: 'Any Hospital' },
              ...hospitals.map((item) => ({ label: item, value: item })),
            ]}
            onChange={setHospital}
          />
        </div>
        <div className="fi">
          <Dropdown
            className="doctor-filter-dropdown"
            ariaLabel="Availability"
            value={availability}
            options={[
              { label: 'Any Availability', value: 'Any Availability' },
              ...[...new Set(doctors.map((doctor) => doctor.availability))].map((item) => ({
                label: item,
                value: item,
              })),
            ]}
            onChange={setAvailability}
          />
        </div>
        <div className="fi">
          <Dropdown
            className="doctor-filter-dropdown"
            ariaLabel="Sort by"
            value={sort}
            options={[
              { label: 'Sort by: Rating', value: 'rating' },
              { label: 'Sort by: Fee', value: 'fee' },
            ]}
            onChange={setSort}
          />
        </div>
        <button type="button" className="text-button" onClick={clearFilters}>
          Clear filters
        </button>
      </section>
      <p className="results-count">
        {shown.length} doctor{shown.length === 1 ? '' : 's'} found
      </p>
      <section className="dg">
        {shown.map((doctor) => (
          <article className="card dc" key={doctor.id}>
            <button
              className={saved.includes(doctor.id) ? 'bm saved' : 'bm'}
              aria-label={saved.includes(doctor.id) ? 'Remove saved doctor' : 'Save doctor'}
              onClick={() => {
                toggleSavedDoctor(doctor.id);
                notify(
                  saved.includes(doctor.id) ? 'Doctor removed from saved list.' : 'Doctor saved.',
                );
              }}
            >
              <Icon name="bkm" />
            </button>
            <div className="tp2">
              <div className="pa">
                <img src={doctorPhoto(doctor)} alt="" />
              </div>
              <div>
                <div className="nm">{doctor.name}</div>
                <div className="sp2">{doctor.specialty}</div>
                <div className="mi">{doctor.qualifications}</div>
                <div className="mi">
                  <Icon name="bld" />
                  {doctor.hospital}
                </div>
                <div className="mi">
                  <span className="doctor-rating">
                    {doctor.reviews ? `★ ${doctor.rating}` : 'New doctor'}
                  </span>
                  <span>
                    <Icon name="clock" /> {doctor.experience} years
                  </span>
                </div>
              </div>
            </div>
            <div className="tg3">
              <span>
                Consultation:{' '}
                {doctor.fee === null ? 'Fee not listed' : `Rs. ${doctor.fee.toLocaleString()}`}
              </span>
              <VerificationBadge status={doctor.verification} />
            </div>
            <div className="ft">
              <span className="avl">
                <Icon name="cal" />
                {doctor.availability}
              </span>
              <div className="doctor-card-actions">
                <button
                  className="profile-link action-button"
                  onClick={() => openModal({ kind: 'doctor', id: doctor.id })}
                >
                  View Profile
                </button>
                <button
                  className="ba action-button"
                  onClick={() =>
                    navigate(
                      `${PATIENT_ROUTES.appointments}?doctor=${encodeURIComponent(doctor.id)}&booking=1`,
                    )
                  }
                >
                  Book Appointment <Icon name="arr" style={{ width: '16px', height: '16px' }} />
                </button>
              </div>
            </div>
          </article>
        ))}
        {!shown.length && (
          <p className="empty">No doctors match these filters. Clear filters to see all doctors.</p>
        )}
      </section>
      <section className="hp">
        <Icon name="hs" />
        <div>
          <b>Need help finding a doctor?</b>
          <small>Ask the AI assistant for help navigating this page.</small>
        </div>
        <button onClick={() => navigate(PATIENT_ROUTES.assistant)}>
          Ask AI Assistant <Icon name="arr" style={{ width: '15px', height: '15px' }} />
        </button>
      </section>
    </>
  );
}
