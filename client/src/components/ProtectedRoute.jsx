import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function ProtectedRoute({ children }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <main className="page"><p className="muted">Checking your session…</p></main>;
  return user ? children : <Navigate to="/" replace state={{ from: location }} />;
}
