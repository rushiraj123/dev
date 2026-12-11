import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { JwtTokenService } from '../../src/modules/auth/tokens.js';

const user = { id: 42, name: 'T', email: 't@example.com', role: 'user' as const, createdAt: 'now' };

describe('JwtTokenService', () => {
  const tokens = new JwtTokenService('secret-a', '1h');

  it('round-trips the user id', () => {
    expect(tokens.verify(tokens.issue(user))).toBe(42);
  });

  it('rejects a token signed with a different secret', () => {
    const foreign = new JwtTokenService('secret-b').issue(user);
    expect(tokens.verify(foreign)).toBeNull();
  });

  it('rejects an expired token', () => {
    const expired = jwt.sign({}, 'secret-a', { subject: '42', expiresIn: -10 });
    expect(tokens.verify(expired)).toBeNull();
  });

  it('rejects a token whose subject is not a user id', () => {
    const weird = jwt.sign({}, 'secret-a', { subject: 'not-a-number' });
    expect(tokens.verify(weird)).toBeNull();
  });

  it('rejects garbage', () => {
    expect(tokens.verify('abc.def.ghi')).toBeNull();
  });
});
