import type { Clock } from '../../clock.js';
import { isUniqueViolation } from '../../db/sqliteErrors.js';
import { ConflictError, ValidationError } from '../../errors.js';
import type { EventRepository } from './event.repository.js';
import type { CreateEventInput, SearchEventsQuery } from './event.schemas.js';
import { amountToCents, type Event } from './event.types.js';

/** Event catalogue management: business rules live here, persistence in the repository. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  create(input: CreateEventInput): Event {
    this.assertInFuture(input.startsAt);
    this.assertCodeAvailable(input.code);

    const now = this.clock.now().toISOString();
    return this.translateUniqueViolation(input.code, () =>
      this.events.create({
        code: input.code,
        name: input.name,
        venue: input.venue,
        category: input.category,
        startsAt: input.startsAt,
        priceCents: amountToCents(input.price),
        seatsAvailable: input.seatsAvailable,
        createdAt: now,
        updatedAt: now,
      }),
    );
  }

  /** Events that have not started yet, soonest first. */
  listUpcoming(): Event[] {
    return this.search({});
  }

  /**
   * Filters the catalogue. Without an explicit `from`, only upcoming events are
   * returned; an explicit `from` lets callers look back at past events.
   */
  search(query: SearchEventsQuery): Event[] {
    return this.events.search({
      nameContains: query.name,
      venueContains: query.venue,
      category: query.category,
      ...(query.from ? { startsFrom: query.from } : { startsAfter: this.clock.now().toISOString() }),
      startsTo: query.to,
      minPriceCents: query.minPrice === undefined ? undefined : amountToCents(query.minPrice),
      maxPriceCents: query.maxPrice === undefined ? undefined : amountToCents(query.maxPrice),
    });
  }

  private assertInFuture(startsAt: string): void {
    if (new Date(startsAt).getTime() <= this.clock.now().getTime()) {
      throw new ValidationError('Event date and time must be in the future', [
        { field: 'startsAt', message: 'Event date and time must be in the future' },
      ]);
    }
  }

  private assertCodeAvailable(code: string, exceptEventId?: number): void {
    const existing = this.events.findByCode(code);
    if (existing && existing.id !== exceptEventId) {
      throw duplicateCode(code);
    }
  }

  /** Covers the race where two writers pass `assertCodeAvailable` at the same time. */
  private translateUniqueViolation<T>(code: string, write: () => T): T {
    try {
      return write();
    } catch (error) {
      if (isUniqueViolation(error)) throw duplicateCode(code);
      throw error;
    }
  }
}

function duplicateCode(code: string): ConflictError {
  return new ConflictError('DUPLICATE_EVENT_CODE', `An event with code "${code}" already exists`);
}
