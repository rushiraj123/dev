const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** 1499 → "₹1,499", 49.99 → "₹49.99", 0 → "Free". */
export function formatPrice(amount: number): string {
  return amount === 0 ? 'Free' : currency.format(amount);
}

const dateTime = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

/** "Sat, 3 Feb 2030, 7:05 pm" in the user's time zone. */
export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

/** Parts used by the ticket-style date badge. */
export function dateBadge(iso: string): { month: string; day: string; weekday: string; time: string } {
  const d = new Date(iso);
  return {
    month: d.toLocaleString('en-IN', { month: 'short' }).toUpperCase(),
    day: String(d.getDate()),
    weekday: d.toLocaleString('en-IN', { weekday: 'short' }),
    time: d.toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit' }),
  };
}
