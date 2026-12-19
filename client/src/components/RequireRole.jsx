import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../store/auth.js';

export function RequireRole({ role }) {
  const user = useAuth((s) => s.user);
  return user?.role === role ? <Outlet /> : <Navigate to="/" replace />;
}
