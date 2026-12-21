import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Unauthorized from '../pages/Unauthorized';

export default function ProtectedRoute({ role, children }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // A signed-in user opening the other role's area gets the 403 page.
  // The API checks the same rule again on every request.
  if (role && user.role !== role) {
    return <Unauthorized />;
  }

  return children;
}
