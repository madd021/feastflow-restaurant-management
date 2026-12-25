import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingState } from '../components/UI';

export const ROLE_WORKPLACE_HOME = {
  ADMIN: '/admin',
  CASHIER: '/cashier',
  KITCHEN_STAFF: '/kitchen',
  CUSTOMER: '/menu',
};

export function isStaffRole(role) {
  return ['ADMIN', 'CASHIER', 'KITCHEN_STAFF'].includes(role);
}

/**
 * Prevents Admin, Cashier, and Kitchen Staff from entering customer storefront pages;
 * redirects them strictly to their assigned workplace.
 */
export function CustomerStorefrontGuard({ children }) {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <LoadingState message="Loading workspace..." />
      </div>
    );
  }

  if (isAuthenticated && isStaffRole(user?.role)) {
    return <Navigate to={ROLE_WORKPLACE_HOME[user.role] || '/admin'} replace />;
  }

  return children;
}

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_WORKPLACE_HOME[user.role] || '/'} replace />;
  }

  return children;
}
