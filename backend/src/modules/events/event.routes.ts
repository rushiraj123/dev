import { Router } from 'express';
import { requireAdmin } from '../../http/auth.middleware.js';
import { parseIdParam } from '../../http/params.js';
import { parseWith } from '../../http/validation.js';
import { addSeatsSchema, createEventSchema, searchEventsSchema, updateEventSchema } from './event.schemas.js';
import type { EventService } from './event.service.js';
import { toEventDto } from './event.types.js';

/** /api/events — every route here sits behind `authenticate`. */
export function eventRouter(events: EventService): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json(events.listUpcoming().map(toEventDto));
  });

  // Registered before any '/:id' route so "search" is never mistaken for an id.
  router.get('/search', (req, res) => {
    const query = parseWith(searchEventsSchema, req.query);
    res.json(events.search(query).map(toEventDto));
  });

  router.post('/', requireAdmin, (req, res) => {
    const input = parseWith(createEventSchema, req.body);
    res.status(201).json(toEventDto(events.create(input)));
  });

  router.put('/:id', requireAdmin, (req, res) => {
    const id = parseIdParam(req.params.id, 'Event');
    const patch = parseWith(updateEventSchema, req.body);
    res.json(toEventDto(events.update(id, patch)));
  });

  router.post('/:id/add-seats', requireAdmin, (req, res) => {
    const id = parseIdParam(req.params.id, 'Event');
    const { seats } = parseWith(addSeatsSchema, req.body);
    res.json(toEventDto(events.addSeats(id, seats)));
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    events.delete(parseIdParam(req.params.id, 'Event'));
    res.status(204).end();
  });

  return router;
}
