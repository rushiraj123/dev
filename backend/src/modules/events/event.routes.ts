import { Router } from 'express';
import { requireAdmin } from '../../http/auth.middleware.js';
import { parseWith } from '../../http/validation.js';
import { createEventSchema, searchEventsSchema } from './event.schemas.js';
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

  return router;
}
