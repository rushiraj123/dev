import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from './AuthContext';

/** Renders children only for signed-in users; otherwise redirects to /login and remembers where they were going. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}

/** Renders children only for admins. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <p className="text-5xl">🔒</p>
        <h1 className="mt-4 font-display text-2xl font-semibold">Admins only</h1>
        <p className="mt-2 text-slate-600">You need an admin account to manage events.</p>
        <Link to="/" className="btn-primary mt-6">
          Back to events
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}

/** Sends already signed-in users away from the login/register pages. */
export function RedirectIfAuthenticated({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return user ? <Navigate to="/" replace /> : <>{children}</>;
}
