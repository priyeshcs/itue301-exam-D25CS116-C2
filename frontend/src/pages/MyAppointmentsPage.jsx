import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { api } from '../api';
import { statusLabels, visitLabels } from '../appointments';
import AppointmentCard from '../components/AppointmentCard';

export default function MyAppointmentsPage() {
  const { token, logout, role } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(role === 'patient');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('All');
  const [visitType, setVisitType] = useState('All');
  const [cancelling, setCancelling] = useState(null);
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    if (role !== 'patient') return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api('/appointments/my', { token, signal: controller.signal })
      .then(result => setAppointments(result.appointments))
      .catch(requestError => {
        if (requestError.name === 'AbortError') return;
        if (requestError.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError('Unable to load your appointments. Please try again.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, role, logout, navigate]);

  async function cancelAppointment(appointmentNo) {
    if (cancelling) return;
    const target = appointments.find(item => item.appointmentNo === appointmentNo);
    if (!target) return;
    setCancelling(appointmentNo);
    setCancelError('');
    try {
      const { appointment } = await api(`/appointments/${target._id}/cancel`, { method: 'PATCH', token });
      setAppointments(current => current.map(item => item._id === appointment._id ? appointment : item));
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setCancelError(requestError.message);
    } finally {
      setCancelling(null);
    }
  }

  const filtered = appointments.filter(appointment =>
    (status === 'All' || appointment.status === status) &&
    (visitType === 'All' || appointment.visitType === visitType)
  );

  return (
    <main className="page">
      <header className="page-heading heading-with-action">
        <div>
          <p className="eyebrow">PATIENT PORTAL</p>
          <h1>My <em>appointments.</em></h1>
          <p>View your visits and track their status.</p>
        </div>
        {role === 'patient' && <Link to="/book" className="primary-button">Book a visit <span aria-hidden="true">↗</span></Link>}
      </header>
      {role !== 'patient' && <p className="notice">Patient appointments are available to patient accounts.</p>}
      {role === 'patient' && (
        <>
          <div className="filter-bar">
            <label>Status<select value={status} onChange={event => setStatus(event.target.value)}>
              <option>All</option>
              {Object.entries(statusLabels).map(([value, title]) => <option key={value} value={value}>{title}</option>)}
            </select></label>
            <label>Visit type<select value={visitType} onChange={event => setVisitType(event.target.value)}>
              <option>All</option>
              {Object.entries(visitLabels).map(([value, title]) => <option key={value} value={value}>{title}</option>)}
            </select></label>
            {!loading && !error && <p className="result-count">{filtered.length} {filtered.length === 1 ? 'visit' : 'visits'}</p>}
          </div>
          {loading && <p className="notice" role="status">Loading appointments…</p>}
          {error && <p className="notice error" role="alert">{error}</p>}
          {cancelError && <p className="notice error" role="alert">{cancelError}</p>}
          {!loading && !error && filtered.length === 0 && <p className="notice">
            {appointments.length ? 'No visits match those filters.' : 'No appointments yet.'}
          </p>}
          <div className="card-grid">
            {filtered.map(appointment => (
              <AppointmentCard key={appointment._id} appointmentNo={appointment.appointmentNo}
                doctorName={appointment.doctorId?.name || 'Doctor record unavailable'}
                date={appointment.date} timeSlot={appointment.timeSlot} visitType={appointment.visitType}
                status={appointment.status} fee={appointment.fee} onCancel={cancelAppointment}
                cancelling={cancelling === appointment.appointmentNo} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
