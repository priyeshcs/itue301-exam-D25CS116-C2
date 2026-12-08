import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { api } from '../api';

const roleLabels = { patient: 'Patient', doctor: 'Doctor', admin: 'Administrator' };

export default function AdminPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [message, setMessage] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api('/admin/users', { token, signal: controller.signal })
      .then(result => setUsers(result.users))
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

  const query = search.trim().toLowerCase();
  const matching = users.filter(account =>
    (!roleFilter || roleFilter === account.role) &&
    (account.name.toLowerCase().includes(query) || account.email.toLowerCase().includes(query))
  );

  function refresh() {
    setLoading(true);
    setLoadError('');
    setUpdateError('');
    setMessage('');
    setRefreshVersion(version => version + 1);
  }

  async function update(account, changes) {
    setSavingId(account._id);
    setUpdateError('');
    setMessage('');
    try {
      const { user: updated } = await api(`/admin/users/${account._id}`, { token, method: 'PATCH', body: changes });
      setUsers(current => current.map(item => item._id === updated._id ? updated : item));
      setMessage(`${account.name}’s account was updated.`);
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
        <p className="eyebrow">CLINIC ADMINISTRATION</p>
        <h1>Admin <em>dashboard.</em></h1>
        <p>Signed in as {user.name}.</p>
      </header>
      <section aria-labelledby="user-directory">
        <header className="heading-with-action">
          <h2 id="user-directory">User management</h2>
          <button type="button" className="outline-button" onClick={refresh} disabled={loading || savingId !== null}>
            Refresh list
          </button>
        </header>
        <div className="filter-bar">
          <label className="admin-search">Search users
            <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Name or email address" />
          </label>
          <label>Role
            <select value={roleFilter} onChange={event => setRoleFilter(event.target.value)}>
              <option value="">All roles</option>
              {Object.entries(roleLabels).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
            </select>
          </label>
          {!loading && !loadError && <p className="result-count">{matching.length} of {users.length} users</p>}
        </div>
        {loading && <p className="notice" role="status">Loading users…</p>}
        {loadError && <p className="notice error" role="alert">{loadError}</p>}
        {updateError && <p className="notice error" role="alert">{updateError}</p>}
        {message && <p className="notice success" role="status">{message}</p>}
        {!loading && !loadError && (
          matching.length ? (
            <ul className="admin-users" aria-label="User accounts">
              {matching.map(account => {
                const active = account.isActive !== false;
                return (
                  <li className="admin-user" key={account._id}>
                    <div className="admin-identity">
                      <strong>{account.name}</strong>
                      <span className="muted">{account.email}</span>
                    </div>
                    <span className={`badge ${active ? 'badge-green' : 'badge-grey'}`}>{active ? 'Active' : 'Suspended'}</span>
                    {account.role === 'admin' ? <span className="admin-protected">Administrator</span> : (
                      <>
                        <select aria-label={`Role for ${account.email}`} value={account.role} disabled={savingId !== null}
                          onChange={event => update(account, { role: event.target.value })}>
                          <option value="patient">Patient</option>
                          <option value="doctor">Doctor</option>
                        </select>
                        <button type="button" className="outline-button" disabled={savingId !== null}
                          onClick={() => update(account, { isActive: !active })}>
                          {savingId === account._id ? 'Saving…' : active ? 'Suspend' : 'Reactivate'}
                        </button>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : <p className="notice">No users match your filters.</p>
        )}
      </section>
    </main>
  );
}
