import { Navigate, Outlet } from 'react-router-dom';
import { roleHome } from '../roleRoutes';
import { useAuth } from '../AuthContext';

export default function ProtectedRoute({ role: requiredRole }) {
  const { token, role } = useAuth();
  if (!token) return <Navigate to="/" replace />;
  if (requiredRole && role !== requiredRole) return <Navigate to={roleHome[role] || '/'} replace />;
  return <Outlet />;
}
