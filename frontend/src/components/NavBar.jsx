import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function NavBar() {
  const { role, token, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  function signOut() {
    logout();
    navigate('/', { replace: true });
  }

  const links = role === 'doctor'
    ? [['/doctor', 'Doctor panel']]
    : [['/book', 'Book a visit'], ['/my-appointments', 'My appointments']];

  return (
    <header className="topbar">
      <Link to="/" className="brand" aria-label="MediSlot Clinic home">
        <span className="brand-mark" aria-hidden="true">+</span> MediSlot<span className="brand-period">.</span>
      </Link>
      {token ? (
        <nav className="nav-links" aria-label="Main navigation">
          {links.map(([path, label]) => (
            <Link to={path} key={path} aria-current={pathname === path ? 'page' : undefined}>{label}</Link>
          ))}
          <button className="quiet-button" type="button" onClick={signOut}>Sign out</button>
        </nav>
      ) : <span className="clinic-label">THE CLINIC PORTAL</span>}
    </header>
  );
}
