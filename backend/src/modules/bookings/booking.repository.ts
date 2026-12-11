import type { Database } from '../../db/database.js';
import type { EventCategory } from '../events/event.types.js';
import type { Booking, BookingEventSummary, BookingStatus } from './booking.types.js';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  unit_price_cents: number;
  total_price_cents: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
}

interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: EventCategory;
  event_starts_at: string;
}

export type NewBooking = Omit<Booking, 'id'>;
export type BookingWithEvent = Booking & { event: BookingEventSummary };

function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    unitPriceCents: row.unit_price_cents,
    totalPriceCents: row.total_price_cents,
    status: row.status,
    bookedAt: row.booked_at,
    cancelledAt: row.cancelled_at,
  };
}

/** Persistence for bookings. */
export class BookingRepository {
  constructor(private readonly db: Database) {}

  create(booking: NewBooking): Booking {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, unit_price_cents, total_price_cents, status, booked_at, cancelled_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        booking.userId,
        booking.eventId,
        booking.tickets,
        booking.unitPriceCents,
        booking.totalPriceCents,
        booking.status,
        booking.bookedAt,
        booking.cancelledAt,
      );
    return { id: Number(result.lastInsertRowid), ...booking };
  }

  findById(id: number): Booking | undefined {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as BookingRow | undefined;
    return row ? toBooking(row) : undefined;
  }

  /** A user's bookings with the event they are for, most recent first. */
  listForUser(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT b.*,
                e.code AS event_code, e.name AS event_name, e.venue AS event_venue,
                e.category AS event_category, e.starts_at AS event_starts_at
           FROM bookings b
           JOIN events e ON e.id = b.event_id
          WHERE b.user_id = ?
          ORDER BY b.booked_at DESC, b.id DESC`,
      )
      .all(userId) as unknown as BookingWithEventRow[];

    return rows.map((row) => ({
      ...toBooking(row),
      event: {
        id: row.event_id,
        code: row.event_code,
        name: row.event_name,
        venue: row.event_venue,
        category: row.event_category,
        startsAt: row.event_starts_at,
      },
    }));
  }

  /**
   * Flips a confirmed booking to cancelled. Returns false if it was not
   * confirmed, which makes double cancellation impossible even under races.
   */
  markCancelled(id: number, cancelledAt: string): boolean {
    const result = this.db
      .prepare(`UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ? AND status = 'confirmed'`)
      .run(cancelledAt, id);
    return result.changes > 0;
  }
}
