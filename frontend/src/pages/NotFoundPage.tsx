import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <p className="font-display text-7xl font-bold text-indigo-200">404</p>
      <h1 className="mt-4 font-display text-2xl font-semibold text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-600">This page doesn't exist, or the show has moved venues.</p>
      <Link to="/" className="btn-primary mt-6">
        Back to events
      </Link>
    </div>
  );
}
