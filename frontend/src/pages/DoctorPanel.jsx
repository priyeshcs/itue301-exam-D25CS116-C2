import { useAuth } from '../AuthContext';

export default function DoctorPanel() {
  const { user } = useAuth();
  return (
    <main className="page">
      <header className="page-heading">
        <p className="eyebrow">CLINIC WORKSPACE</p>
        <h1>Doctor <em>panel.</em></h1>
        <p>Signed in as {user.name}.</p>
      </header>
      <section className="form-panel">
        <h2>Appointment status updates</h2>
        <p className="muted">Visits progress from booked to checked in, in consultation, and completed.</p>
      </section>
    </main>
  );
}
