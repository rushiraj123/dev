import { Router, type RequestHandler } from 'express';
import { currentUser } from '../../http/auth.middleware.js';
import { parseIdParam } from '../../http/params.js';
import { parseWith } from '../../http/validation.js';
import { bookTicketsSchema } from './booking.schemas.js';
import type { BookingService } from './booking.service.js';
import { toBookingDto } from './booking.types.js';

/** Booking routes, mounted at /api. Each route requires authentication. */
export function bookingRouter(bookings: BookingService, requireAuth: RequestHandler): Router {
  const router = Router();

  router.post('/events/:id/book', requireAuth, (req, res) => {
    const eventId = parseIdParam(req.params.id, 'Event');
    const { tickets } = parseWith(bookTicketsSchema, req.body);
    const booking = bookings.book(currentUser(req).id, eventId, tickets);
    res.status(201).json(toBookingDto(booking));
  });

  return router;
}
