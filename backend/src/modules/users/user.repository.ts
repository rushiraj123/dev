import type { Database } from '../../db/database.js';
import type { Role, User } from './user.types.js';

interface UserRow {
  id: number;
  name: string;
  email: string;
  role: Role;
  password_hash: string;
  created_at: string;
}

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
  };
}

/** Persistence for users. Knows SQL; knows nothing about HTTP or business rules. */
export class UserRepository {
  constructor(private readonly db: Database) {}

  create(user: NewUser): User {
    const result = this.db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(user.name, user.email, user.passwordHash, user.role, user.createdAt);
    return { id: Number(result.lastInsertRowid), ...user };
  }

  /** Makes the user an admin with the given password hash. */
  promoteToAdmin(id: number, passwordHash: string): void {
    this.db.prepare(`UPDATE users SET role = 'admin', password_hash = ? WHERE id = ?`).run(passwordHash, id);
  }

  findByEmail(email: string): User | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
    return row ? toUser(row) : undefined;
  }

  findById(id: number): User | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
    return row ? toUser(row) : undefined;
  }
}
