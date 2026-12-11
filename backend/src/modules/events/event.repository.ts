import type { Database } from '../../db/database.js';
import type { Event, EventCategory } from './event.types.js';

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  starts_at: string;
  price_cents: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export type NewEvent = Omit<Event, 'id'>;

/** All criteria are optional and combined with AND. Date bounds are ISO-8601 UTC strings. */
export interface EventSearchCriteria {
  nameContains?: string;
  venueContains?: string;
  category?: EventCategory;
  /** Exclusive lower bound (used for "upcoming": strictly after now). */
  startsAfter?: string;
  /** Inclusive lower bound. */
  startsFrom?: string;
  /** Inclusive upper bound. */
  startsTo?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
}

/** Escapes LIKE wildcards so user input is matched literally. */
function likeContains(text: string): string {
  return `%${text.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

function toEvent(row: EventRow): Event {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    startsAt: row.starts_at,
    priceCents: row.price_cents,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Persistence for events. */
export class EventRepository {
  constructor(private readonly db: Database) {}

  create(event: NewEvent): Event {
    const result = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, starts_at, price_cents, seats_available, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        event.code,
        event.name,
        event.venue,
        event.category,
        event.startsAt,
        event.priceCents,
        event.seatsAvailable,
        event.createdAt,
        event.updatedAt,
      );
    return { id: Number(result.lastInsertRowid), ...event };
  }

  /** Writes every mutable column of `event`. */
  save(event: Event): Event {
    this.db
      .prepare(
        `UPDATE events
            SET code = ?, name = ?, venue = ?, category = ?, starts_at = ?,
                price_cents = ?, seats_available = ?, updated_at = ?
          WHERE id = ?`,
      )
      .run(
        event.code,
        event.name,
        event.venue,
        event.category,
        event.startsAt,
        event.priceCents,
        event.seatsAvailable,
        event.updatedAt,
        event.id,
      );
    return event;
  }

  /**
   * Atomically takes `count` seats if at least that many remain. The check and
   * the decrement happen in one statement, so concurrent bookings can never
   * oversell. Returns false when there were not enough seats.
   */
  takeSeats(id: number, count: number): boolean {
    const result = this.db
      .prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?')
      .run(count, id, count);
    return result.changes > 0;
  }

  /** Adds `count` seats (new capacity or tickets returned by a cancellation). */
  returnSeats(id: number, count: number): void {
    this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(count, id);
  }

  /** Returns false if there was no such event. */
  delete(id: number): boolean {
    return this.db.prepare('DELETE FROM events WHERE id = ?').run(id).changes > 0;
  }

  findById(id: number): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    return row ? toEvent(row) : undefined;
  }

  /** Events matching every given criterion, soonest first. */
  search(criteria: EventSearchCriteria): Event[] {
    const clauses: string[] = [];
    const params: Array<string | number> = [];
    const where = (clause: string, value: string | number) => {
      clauses.push(clause);
      params.push(value);
    };

    if (criteria.nameContains) where(`name LIKE ? ESCAPE '\\'`, likeContains(criteria.nameContains));
    if (criteria.venueContains) where(`venue LIKE ? ESCAPE '\\'`, likeContains(criteria.venueContains));
    if (criteria.category) where('category = ?', criteria.category);
    if (criteria.startsAfter) where('starts_at > ?', criteria.startsAfter);
    if (criteria.startsFrom) where('starts_at >= ?', criteria.startsFrom);
    if (criteria.startsTo) where('starts_at <= ?', criteria.startsTo);
    if (criteria.minPriceCents !== undefined) where('price_cents >= ?', criteria.minPriceCents);
    if (criteria.maxPriceCents !== undefined) where('price_cents <= ?', criteria.maxPriceCents);

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${whereSql} ORDER BY starts_at ASC, id ASC`)
      .all(...params) as unknown as EventRow[];
    return rows.map(toEvent);
  }

  findByCode(code: string): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as EventRow | undefined;
    return row ? toEvent(row) : undefined;
  }
}
