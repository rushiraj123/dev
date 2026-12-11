import type { Request, RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors.js';
import type { AuthService } from '../modules/auth/auth.service.js';
import type { PublicUser } from '../modules/users/user.types.js';

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by `authenticate` once the bearer token has been verified. */
    user?: PublicUser;
  }
}

/** Requires a valid `Authorization: Bearer <jwt>` header belonging to an existing user. */
export function authenticate(auth: AuthService): RequestHandler {
  return (req, _res, next) => {
    const header = req.get('authorization') ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new UnauthorizedError();
    }
    const user = auth.userForToken(token);
    if (!user) {
      throw new UnauthorizedError('Your session is invalid or has expired. Please log in again.');
    }
    req.user = user;
    next();
  };
}

/** Must run after `authenticate`. Allows only admins through. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') {
    throw new ForbiddenError('Only admins can perform this action');
  }
  next();
};

/** The authenticated user. Only call from handlers mounted behind `authenticate`. */
export function currentUser(req: Request): PublicUser {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
}
