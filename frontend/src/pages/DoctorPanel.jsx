import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { api } from '../api';
import AppointmentCard from '../components/AppointmentCard';

const nextStages = {
  booked: { status: 'checked-in', action: 'Check in' },
  'checked-in': { status: 'in-consultation', action: 'Start consultation' },
  'in-consultation': { status: 'completed', action: 'Complete visit' }
};

export default function DoctorPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api('/appointments/doctor', { token, signal: controller.signal })
      .then(result => setAppointments(result.appointments))
      .catch(error => {
        if (controller.signal.aborted) return;
        if (error.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, logout, navigate, refreshVersion]);

  function refresh() {
    setLoading(true);
    setLoadError('');
    setUpdateError('');
    setRefreshVersion(version => version + 1);
  }

  async function advance(id, status) {
    setSavingId(id);
    setUpdateError('');
    try {
      const { appointment } = await api(`/appointments/${id}/status`, {
        token, method: 'PATCH', body: { status }
      });
      setAppointments(current => current.map(visit =>
        visit._id === id ? { ...visit, status: appointment.status } : visit
      ));
    } catch (error) {
      if (error.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setUpdateError(error.message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <main className="page">
      <header className="page-heading">
        <p className="eyebrow">CLINIC WORKSPACE</p>
        <h1>Doctor <em>panel.</em></h1>
        <p>Signed in as {user.name}.</p>
      </header>
      <section aria-labelledby="doctor-appointments">
        <header className="heading-with-action page-heading">
          <h2 id="doctor-appointments">Appointments</h2>
          <button className="outline-button" type="button" onClick={refresh} disabled={loading || savingId !== null}>
            Refresh list
          </button>
        </header>
        {loading && <p className="notice" role="status">Loading appointments…</p>}
        {loadError && <p className="notice error" role="alert">{loadError}</p>}
        {updateError && <p className="notice error" role="alert">{updateError}</p>}
        {!loading && !loadError && (
          appointments.length ? (
            <div className="card-grid">
              {appointments.map(visit => {
                const next = nextStages[visit.status];
                return (
                  <AppointmentCard key={visit._id} {...visit} patientName={visit.patientId?.name || 'Patient record unavailable'}>
                    {next && (
                      <button className="primary-button cancel-button" type="button" disabled={savingId !== null}
                        onClick={() => advance(visit._id, next.status)}>
                        {savingId === visit._id ? 'Saving…' : next.action}
                      </button>
                    )}
                  </AppointmentCard>
                );
              })}
            </div>
          ) : <p className="notice">No appointments have been booked for your doctor profile yet.</p>
        )}
      </section>
    </main>
  );
}
