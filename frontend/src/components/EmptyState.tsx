import type { ReactNode } from 'react';

export function EmptyState({ emoji, title, children }: { emoji: string; title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-3xl" aria-hidden="true">
        {emoji}
      </span>
      <h2 className="mt-4 font-display text-xl font-semibold text-slate-900">{title}</h2>
      {children && <div className="mt-2 max-w-sm text-slate-600">{children}</div>}
    </div>
  );
}
