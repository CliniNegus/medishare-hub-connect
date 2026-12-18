import { Navigate } from 'react-router-dom';

// Administrators sign in through the same verified session as the other routes.
// Do not expose an administrator registration form on this route.
export default function AdminAuth() {
  return <Navigate to="/auth" replace />;
}
