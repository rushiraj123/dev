import type { EventCategory } from '../api/types';

/** Visual identity per category: badge colours, a header gradient and an emoji motif. */
export const CATEGORY_STYLES: Record<EventCategory, { badge: string; gradient: string; emoji: string; label: string }> = {
  concert: { badge: 'bg-fuchsia-100 text-fuchsia-700', gradient: 'from-fuchsia-500 via-purple-500 to-indigo-600', emoji: '🎸', label: 'Concert' },
  conference: { badge: 'bg-sky-100 text-sky-700', gradient: 'from-sky-500 via-blue-500 to-indigo-600', emoji: '🎤', label: 'Conference' },
  sports: { badge: 'bg-emerald-100 text-emerald-700', gradient: 'from-emerald-500 via-teal-500 to-cyan-600', emoji: '🏟️', label: 'Sports' },
  theatre: { badge: 'bg-amber-100 text-amber-800', gradient: 'from-amber-400 via-orange-500 to-rose-500', emoji: '🎭', label: 'Theatre' },
  comedy: { badge: 'bg-orange-100 text-orange-700', gradient: 'from-orange-400 via-pink-500 to-rose-500', emoji: '😂', label: 'Comedy' },
  other: { badge: 'bg-slate-100 text-slate-700', gradient: 'from-slate-500 via-slate-600 to-slate-800', emoji: '✨', label: 'Other' },
};

export function CategoryBadge({ category, className = '' }: { category: EventCategory; className?: string }) {
  const style = CATEGORY_STYLES[category] ?? CATEGORY_STYLES.other;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.badge} ${className}`}>
      {style.label}
    </span>
  );
}
