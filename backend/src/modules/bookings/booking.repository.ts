import type { Database } from '../../db/database.js';
import type { Booking, BookingStatus } from './booking.types.js';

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

export type NewBooking = Omit<Booking, 'id'>;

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
}
