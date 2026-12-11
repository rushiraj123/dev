import type { ReactNode } from 'react';
import { Logo } from '../components/Logo';

/** Split-screen layout shared by the login and registration pages. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-ink-900 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute -top-32 -left-24 h-96 w-96 rounded-full bg-indigo-600/40 blur-3xl" />
        <div className="absolute -right-24 -bottom-24 h-[28rem] w-[28rem] rounded-full bg-fuchsia-600/30 blur-3xl" />
        <Logo inverted className="relative" />

        <div className="relative">
          <div className="relative mx-auto h-64 w-full max-w-md">
            {[
              { rotate: '-rotate-6', offset: 'top-6 left-4', from: 'from-fuchsia-500', to: 'to-indigo-600', label: 'CONCERT', name: 'Monsoon Indie Nights' },
              { rotate: 'rotate-3', offset: 'top-16 left-16', from: 'from-amber-400', to: 'to-rose-500', label: 'THEATRE', name: "A Midsummer Night's Dream" },
            ].map((t) => (
              <div key={t.name} className={`absolute ${t.offset} ${t.rotate} w-72 overflow-hidden rounded-2xl bg-white shadow-2xl`}>
                <div className={`h-16 bg-gradient-to-br ${t.from} ${t.to} px-4 pt-3 text-[10px] font-bold tracking-widest text-white/90`}>{t.label}</div>
                <div className="flex items-center justify-between border-t-2 border-dashed border-slate-200 px-4 py-3">
                  <span className="font-display text-sm font-semibold text-slate-800">{t.name}</span>
                  <span className="rounded-md bg-indigo-600 px-2 py-1 text-[10px] font-semibold text-white">ADMIT 2</span>
                </div>
              </div>
            ))}
          </div>
          <h2 className="mt-6 font-display text-4xl leading-tight font-semibold text-white">
            Your next great night out
            <br />
            <span className="bg-gradient-to-r from-indigo-300 to-fuchsia-300 bg-clip-text text-transparent">is one tap away.</span>
          </h2>
          <p className="mt-4 max-w-md text-indigo-100/70">
            Concerts, conferences, sports and theatre. Find what's on, grab your seats and manage every booking in one place.
          </p>
        </div>
        <p className="relative text-sm text-indigo-200/50">© EventPass, a TDD kata project</p>
      </aside>

      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-sm animate-slide-up">
          <Logo className="mb-10 lg:hidden" />
          <h1 className="font-display text-3xl font-semibold text-slate-900">{title}</h1>
          <p className="mt-2 text-slate-600">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
