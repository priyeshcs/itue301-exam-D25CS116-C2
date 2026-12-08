import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { api } from '../api';
import { timeSlots, todayAtClinic, visitLabels } from '../appointments';

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(todayAtClinic);
  const [timeSlot, setTimeSlot] = useState('');
  const [visitType, setVisitType] = useState('in-person');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    api('/doctors', { signal: controller.signal })
      .then(result => setDoctors(result.doctors))
      .catch(requestError => {
        if (requestError.name !== 'AbortError') setLoadError('Unable to load doctors. Please reload to try again.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const doctor = doctors.find(item => item._id === doctorId);
  const fee = doctor
    ? (visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee)
    : null;

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setConfirmation(null);
    try {
      const { appointment } = await api('/appointments', {
        method: 'POST', token, body: { doctorId, date, timeSlot, visitType }
      });
      setConfirmation(appointment.appointmentNo);
      setTimeSlot('');
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <header className="page-heading">
        <p className="eyebrow">PATIENT PORTAL</p>
        <h1>Book a <em>visit.</em></h1>
        <p>Choose your specialist, appointment time, and visit type.</p>
      </header>
      {loading && <p className="notice" role="status">Loading doctors…</p>}
      {loadError && <p className="notice error" role="alert">{loadError}</p>}
      {!loading && !loadError && (
        <form className="booking-layout" onSubmit={submit}>
          <section className="form-panel stack">
            <h2>Appointment details</h2>
            <label>Doctor
              <select value={doctorId} onChange={event => setDoctorId(event.target.value)} required>
                <option value="">Select a specialist</option>
                {doctors.map(item => <option key={item._id} value={item._id} disabled={!item.isAvailable}>
                  {item.name} · {item.specialization}{!item.isAvailable ? ' (Unavailable)' : ''}
                </option>)}
              </select>
            </label>
            <div className="form-row">
              <label>Date<input type="date" min={todayAtClinic()} value={date}
                onChange={event => setDate(event.target.value)} required /></label>
              <label>Time slot
                <select value={timeSlot} onChange={event => setTimeSlot(event.target.value)} required>
                  <option value="">Select a time</option>
                  {timeSlots.map(slot => <option key={slot}>{slot}</option>)}
                </select>
              </label>
            </div>
            <fieldset>
              <legend>Visit type</legend>
              <div className="visit-options">
                {Object.entries(visitLabels).map(([value, title]) => (
                  <label key={value} className={visitType === value ? 'selected' : ''}>
                    <input type="radio" name="visitType" value={value} checked={visitType === value}
                      onChange={event => setVisitType(event.target.value)} />{title}
                  </label>
                ))}
              </div>
            </fieldset>
            {error && <p role="alert" className="notice error">{error}</p>}
            {confirmation && <p className="notice success" role="status">Appointment booked. Your reference is{' '}
              <strong>{confirmation}</strong>. <Link to="/my-appointments">View your appointments</Link></p>}
          </section>
          <aside className="booking-summary">
            <h2>Visit summary</h2>
            <p>{doctor ? `${doctor.name} · ${doctor.specialization}` : 'Choose a doctor to see your fee.'}</p>
            <p className="fee" aria-live="polite">Payable fee <span>{fee === null ? '—' : `₹${fee.toLocaleString('en-IN')}`}</span></p>
            <button className="primary-button full" type="submit" disabled={saving || !doctor || !date || !timeSlot}>
              {saving ? 'Booking…' : 'Confirm booking'} <span aria-hidden="true">↗</span>
            </button>
          </aside>
        </form>
      )}
    </main>
  );
}
