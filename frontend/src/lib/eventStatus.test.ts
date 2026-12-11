import { describe, expect, it } from 'vitest';
import { getBookability, seatsLabel } from './eventStatus';

const NOW = new Date('2030-01-01T10:00:00.000Z');
const event = (overrides: Partial<{ startsAt: string; seatsAvailable: number }> = {}) => ({
  startsAt: '2030-01-05T19:00:00.000Z',
  seatsAvailable: 25,
  ...overrides,
});

describe('getBookability', () => {
  it('allows booking an upcoming event with seats left', () => {
    expect(getBookability(event(), NOW)).toEqual({ canBook: true, reason: 'available', label: 'Book' });
  });

  it('blocks a sold-out event', () => {
    expect(getBookability(event({ seatsAvailable: 0 }), NOW)).toEqual({
      canBook: false,
      reason: 'sold-out',
      label: 'Sold out',
    });
  });

  it('blocks an event that starts right now or has started', () => {
    for (const startsAt of ['2030-01-01T10:00:00.000Z', '2029-12-31T10:00:00.000Z']) {
      expect(getBookability(event({ startsAt }), NOW)).toEqual({
        canBook: false,
        reason: 'started',
        label: 'Event started',
      });
    }
  });

  it('reports "started" before "sold out" when both apply', () => {
    expect(getBookability(event({ startsAt: '2029-01-01T00:00:00.000Z', seatsAvailable: 0 }), NOW).reason).toBe(
      'started',
    );
  });
});

describe('seatsLabel', () => {
  it.each([
    [0, 'Sold out', 'none'],
    [1, 'Only 1 seat left', 'low'],
    [10, 'Only 10 seats left', 'low'],
    [11, '11 seats left', 'plenty'],
    [1500, '1,500 seats left', 'plenty'],
  ])('%i seats → "%s" (%s)', (seats, text, level) => {
    expect(seatsLabel(seats)).toEqual({ text, level });
  });
});
