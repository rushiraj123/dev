import jwt from 'jsonwebtoken';
import type { PublicUser } from '../users/user.types.js';

/** Issues and verifies access tokens. */
export interface TokenService {
  issue(user: PublicUser): string;
  /** Returns the user id the token was issued for, or null if invalid/expired. */
  verify(token: string): number | null;
}

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string = '12h',
  ) {}

  issue(user: PublicUser): string {
    return jwt.sign({ role: user.role }, this.secret, {
      subject: String(user.id),
      expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  verify(token: string): number | null {
    try {
      const payload = jwt.verify(token, this.secret);
      const userId = typeof payload === 'object' ? Number(payload.sub) : NaN;
      return Number.isInteger(userId) ? userId : null;
    } catch {
      return null;
    }
  }
}
