import { Router } from 'express';
import { requireAdmin } from '../../http/auth.middleware.js';
import { parseWith } from '../../http/validation.js';
import { createEventSchema } from './event.schemas.js';
import type { EventService } from './event.service.js';
import { toEventDto } from './event.types.js';

/** /api/events — every route here sits behind `authenticate`. */
export function eventRouter(events: EventService): Router {
  const router = Router();

  router.post('/', requireAdmin, (req, res) => {
    const input = parseWith(createEventSchema, req.body);
    res.status(201).json(toEventDto(events.create(input)));
  });

  return router;
}
