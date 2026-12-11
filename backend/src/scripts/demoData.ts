import type { CreateEventInput } from '../modules/events/event.schemas.js';

/** Returns an ISO timestamp `days` from `now`, at the given UTC hour. */
function daysFromNow(now: Date, days: number, utcHour: number, utcMinute = 0): string {
  const date = new Date(now);
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(utcHour, utcMinute, 0, 0);
  return date.toISOString();
}

/** A small, varied catalogue so a fresh install has something to browse and book. */
export function demoEvents(now: Date): CreateEventInput[] {
  return [
    { code: 'MONSOON-26', name: 'Monsoon Indie Nights', venue: 'Phoenix Arena, Mumbai', category: 'concert', startsAt: daysFromNow(now, 3, 14), price: 1499, seatsAvailable: 240 },
    { code: 'DEVSUMMIT', name: 'DevSummit: Building with AI', venue: 'Bangalore International Centre', category: 'conference', startsAt: daysFromNow(now, 12, 4), price: 4999, seatsAvailable: 500 },
    { code: 'DERBY-01', name: 'City Derby: Blues vs Reds', venue: 'National Stadium, Delhi', category: 'sports', startsAt: daysFromNow(now, 6, 13, 30), price: 899, seatsAvailable: 1200 },
    { code: 'DREAM-PLAY', name: "A Midsummer Night's Dream", venue: 'Prithvi Theatre, Mumbai', category: 'theatre', startsAt: daysFromNow(now, 9, 14, 30), price: 750, seatsAvailable: 4 },
    { code: 'STANDUP-SAT', name: 'Stand-up Saturday', venue: 'The Laugh Store, Pune', category: 'comedy', startsAt: daysFromNow(now, 2, 15), price: 499, seatsAvailable: 0 },
    { code: 'JAZZ-BAY', name: 'Jazz by the Bay', venue: 'Marine Drive Amphitheatre', category: 'concert', startsAt: daysFromNow(now, 20, 13), price: 1999, seatsAvailable: 150 },
    { code: 'PRODCON', name: 'Product Leaders Meetup', venue: 'HICC, Hyderabad', category: 'conference', startsAt: daysFromNow(now, 30, 4, 30), price: 0, seatsAvailable: 80 },
    { code: 'T20-FINAL', name: 'Corporate T20 Final', venue: 'Wankhede Stadium, Mumbai', category: 'sports', startsAt: daysFromNow(now, 15, 10), price: 350, seatsAvailable: 3000 },
    { code: 'CRAFT-FAIR', name: 'Makers & Crafts Fair', venue: 'Dilli Haat, Delhi', category: 'other', startsAt: daysFromNow(now, 25, 5), price: 100, seatsAvailable: 600 },
  ];
}
