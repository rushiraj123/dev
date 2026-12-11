import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { LogOutIcon } from './icons';
import { Logo } from './Logo';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-white/15 text-white' : 'text-indigo-100/80 hover:bg-white/10 hover:text-white'}`;

/** Shell for signed-in pages: sticky top bar with navigation and account controls. */
export function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const onLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const initials = user?.name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const links = (
    <>
      <NavLink to="/" end className={linkClass} onClick={() => setMenuOpen(false)}>
        Events
      </NavLink>
      <NavLink to="/bookings" className={linkClass} onClick={() => setMenuOpen(false)}>
        My bookings
      </NavLink>
      {isAdmin && (
        <NavLink to="/admin" className={linkClass} onClick={() => setMenuOpen(false)}>
          Admin
        </NavLink>
      )}
    </>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-900/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Logo inverted />
            <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
              {links}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2.5 sm:flex">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-400 to-fuchsia-400 text-xs font-bold text-white" aria-hidden="true">
                {initials}
              </span>
              <div className="leading-tight">
                <p className="text-sm font-medium text-white">{user?.name}</p>
                <p className="text-xs text-indigo-200/70">{isAdmin ? 'Administrator' : user?.email}</p>
              </div>
            </div>
            <button type="button" onClick={onLogout} className="btn rounded-lg px-3 text-indigo-100/80 hover:bg-white/10 hover:text-white">
              <LogOutIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Log out</span>
              <span className="sr-only sm:hidden">Log out</span>
            </button>
            <button
              type="button"
              className="btn rounded-lg px-2.5 text-white hover:bg-white/10 md:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="sr-only">Toggle menu</span>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path d={menuOpen ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16'} strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav id="mobile-nav" aria-label="Mobile" className="flex animate-slide-up flex-col gap-1 border-t border-white/10 px-4 py-3 md:hidden">
            {links}
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>EventPass: an Event Ticket Booking System built test-first.</p>
          <p>React · Tailwind · Express · SQLite</p>
        </div>
      </footer>
    </div>
  );
}
