import type { Clock } from '../../clock.js';
import { isUniqueViolation } from '../../db/sqliteErrors.js';
import { ConflictError, UnauthorizedError } from '../../errors.js';
import type { UserRepository } from '../users/user.repository.js';
import { toPublicUser, type PublicUser } from '../users/user.types.js';
import { parseWith } from '../../http/validation.js';
import { registerSchema, type LoginInput, type RegisterInput } from './auth.schemas.js';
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

  /**
   * Verifies credentials. Unknown email and wrong password produce the same
   * error so the endpoint cannot be used to discover registered accounts.
   */
  async login(input: LoginInput): Promise<AuthResult> {
    const user = this.users.findByEmail(input.email);
    const valid = user ? await this.hasher.verify(input.password, user.passwordHash) : false;
    if (!user || !valid) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }
    return this.authResultFor(toPublicUser(user));
  }

  /**
   * Makes sure an admin account exists for the given credentials (used by the
   * seed script). An existing account with that email is promoted and its
   * password is set to the configured one, so the documented login always works.
   */
  async ensureAdmin(credentials: RegisterInput): Promise<PublicUser> {
    const input = parseWith(registerSchema, credentials);
    const passwordHash = await this.hasher.hash(input.password);
    const existing = this.users.findByEmail(input.email);
    if (existing) {
      this.users.promoteToAdmin(existing.id, passwordHash);
      return toPublicUser({ ...existing, role: 'admin', passwordHash });
    }
    const admin = this.users.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'admin',
      createdAt: this.clock.now().toISOString(),
    });
    return toPublicUser(admin);
  }

  /** Resolves a bearer token to the (still existing) user it was issued for. */
  userForToken(token: string): PublicUser | null {
    const userId = this.tokens.verify(token);
    const user = userId === null ? undefined : this.users.findById(userId);
    return user ? toPublicUser(user) : null;
  }

  private authResultFor(user: PublicUser): AuthResult {
    return { token: this.tokens.issue(user), user };
  }
}

function emailTaken(): ConflictError {
  return new ConflictError('EMAIL_TAKEN', 'An account with this email already exists');
}
