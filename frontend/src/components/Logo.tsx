import { Link } from 'react-router';

export function Logo({ inverted = false, className = '' }: { inverted?: boolean; className?: string }) {
  return (
    <Link to="/" className={`inline-flex items-center gap-2.5 ${className}`} aria-label="EventPass home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/30">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
          <path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.5a2.5 2.5 0 0 0 0 5V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.5a2.5 2.5 0 0 0 0-5z" />
        </svg>
      </span>
      <span className={`font-display text-xl font-bold tracking-tight ${inverted ? 'text-white' : 'text-slate-900'}`}>
        Event<span className="text-indigo-500">Pass</span>
      </span>
    </Link>
  );
}
