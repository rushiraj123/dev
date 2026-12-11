import { Router } from 'express';
import { parseWith } from '../../http/validation.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import type { AuthService } from './auth.service.js';

export function authRouter(auth: AuthService): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const input = parseWith(registerSchema, req.body);
    res.status(201).json(await auth.register(input));
  });

  router.post('/login', async (req, res) => {
    const input = parseWith(loginSchema, req.body);
    res.json(await auth.login(input));
  });

  return router;
}
