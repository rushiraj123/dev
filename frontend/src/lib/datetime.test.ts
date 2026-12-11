import { describe, expect, it } from 'vitest';
import { endOfLocalDay, fromDateTimeLocal, startOfLocalDay, toDateTimeLocal } from './datetime';

describe('datetime-local conversion', () => {
  it('converts an ISO timestamp to a datetime-local value in local time', () => {
    const iso = new Date(2030, 1, 3, 19, 5).toISOString(); // 3 Feb 2030 19:05 local
    expect(toDateTimeLocal(iso)).toBe('2030-02-03T19:05');
  });

  it('converts a datetime-local value back to an ISO timestamp (UTC)', () => {
    expect(fromDateTimeLocal('2030-02-03T19:05')).toBe(new Date(2030, 1, 3, 19, 5).toISOString());
  });

  it('round-trips', () => {
    expect(toDateTimeLocal(fromDateTimeLocal('2031-12-31T23:59'))).toBe('2031-12-31T23:59');
  });

  it('returns an empty string for an empty or invalid value', () => {
    expect(fromDateTimeLocal('')).toBe('');
    expect(fromDateTimeLocal('garbage')).toBe('');
  });
});

describe('local day boundaries (for the date-range filter)', () => {
  it('maps a date to the first and last millisecond of that local day', () => {
    expect(startOfLocalDay('2030-02-03')).toBe(new Date(2030, 1, 3, 0, 0, 0, 0).toISOString());
    expect(endOfLocalDay('2030-02-03')).toBe(new Date(2030, 1, 3, 23, 59, 59, 999).toISOString());
  });
});
