/**
 * Helpers for <input type="datetime-local"> and <input type="date">, which
 * work in the browser's local time, while the API speaks ISO-8601 UTC.
 */

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO timestamp → "YYYY-MM-DDTHH:mm" in local time. */
export function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "YYYY-MM-DDTHH:mm" (local) → ISO timestamp, or '' if the value is empty/invalid. */
export function fromDateTimeLocal(value: string): string {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

function localDay(date: string, hours: number, minutes: number, seconds: number, ms: number): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, hours, minutes, seconds, ms).toISOString();
}

/** "YYYY-MM-DD" → ISO timestamp of local midnight. */
export const startOfLocalDay = (date: string) => localDay(date, 0, 0, 0, 0);

/** "YYYY-MM-DD" → ISO timestamp of the last millisecond of that local day. */
export const endOfLocalDay = (date: string) => localDay(date, 23, 59, 59, 999);
