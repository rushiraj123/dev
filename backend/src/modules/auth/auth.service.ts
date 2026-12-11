import type { Clock } from '../../clock.js';
import { isUniqueViolation } from '../../db/sqliteErrors.js';
import { ConflictError } from '../../errors.js';
import type { UserRepository } from '../users/user.repository.js';
import { toPublicUser, type PublicUser } from '../users/user.types.js';
import type { RegisterInput } from './auth.schemas.js';
import type { PasswordHasher } from './password.js';
import type { TokenService } from './tokens.js';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

/** Registration, login and token → user resolution. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly clock: Clock,
  ) {}

  /** Creates a regular (non-admin) user. Admins are only created by the seed script. */
  async register(input: RegisterInput): Promise<AuthResult> {
    if (this.users.findByEmail(input.email)) {
      throw emailTaken();
    }
    const passwordHash = await this.hasher.hash(input.password);
    try {
      const user = this.users.create({
        name: input.name,
        email: input.email,
        passwordHash,
        role: 'user',
        createdAt: this.clock.now().toISOString(),
      });
      return this.authResultFor(toPublicUser(user));
    } catch (error) {
      // Two concurrent registrations can both pass the check above.
      if (isUniqueViolation(error)) throw emailTaken();
      throw error;
    }
  }

  private authResultFor(user: PublicUser): AuthResult {
    return { token: this.tokens.issue(user), user };
  }
}

function emailTaken(): ConflictError {
  return new ConflictError('EMAIL_TAKEN', 'An account with this email already exists');
}
