import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const emptyForm = { name: '', phone: '', email: '', password: '' };

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (token) return <Navigate to={role === 'doctor' ? '/doctor' : '/my-appointments'} replace />;

  function update(event) {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (creating) {
        await api('/auth/register', { method: 'POST', body: form });
        setCreating(false);
      }
      const { user, token: sessionToken } = await api('/auth/login', {
        method: 'POST', body: { email: form.email, password: form.password }
      });
      login(user, sessionToken);
      navigate(user.role === 'doctor' ? '/doctor' : '/my-appointments', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-layout">
      <section className="cover">
        <div className="cover-type">
          <p className="eyebrow">MEDISLOT MULTISPECIALITY CLINIC</p>
          <h1>Care on<br />your<br /><em>terms.</em></h1>
        </div>
        <img className="cover-art" src="/clinic-cover.webp" alt="" />
        <p className="cover-caption">Find a specialist. Make time for your health.</p>
      </section>
      <section className="login-content" aria-labelledby="login-heading">
        <div className="login-inner">
          <p className="eyebrow">YOUR CLINIC PORTAL</p>
          <h2 id="login-heading">{creating ? 'Create an account.' : 'Welcome back.'}</h2>
          <p className="muted">{creating ? 'Register as a patient to book a visit.' : 'Sign in to book a visit or manage your appointments.'}</p>
          <form className="stack" onSubmit={submit}>
            {creating && <>
              <label>Full name<input name="name" autoComplete="name" value={form.name} onChange={update} required /></label>
              <label>Phone number<input name="phone" type="tel" inputMode="numeric" pattern="[0-9]{10}" autoComplete="tel-national"
                placeholder="10 digits" value={form.phone} onChange={update} required /></label>
            </>}
            <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com"
              value={form.email} onChange={update} required /></label>
            <label>Password<input name="password" type="password" autoComplete={creating ? 'new-password' : 'current-password'}
              placeholder="Enter your password" value={form.password} onChange={update} minLength={creating ? 8 : undefined} required /></label>
            {error && <p className="notice error" role="alert">{error}</p>}
            <button className="primary-button full" type="submit" disabled={loading}>
              {loading ? 'Please wait…' : creating ? 'Create account' : 'Sign in'} <span aria-hidden="true">↗</span>
            </button>
          </form>
          <p className="switch-mode">{creating ? 'Already registered?' : 'New to MediSlot?'}{' '}
            <button className="text-button" type="button" disabled={loading} onClick={() => {
              setCreating(current => !current);
              setError('');
            }}>{creating ? 'Sign in' : 'Create an account'}</button>
          </p>
        </div>
      </section>
    </main>
  );
}
