import { describe, expect, it } from 'vitest';
import { signAccessToken, verifyAccessToken } from '../src/common/utils/jwt';
import { hashPassword, verifyPassword } from '../src/common/utils/password';
import { registerSchema } from '../src/modules/auth/auth.dto';

describe('JWT utils', () => {
  it('signs and verifies a round-trip token', () => {
    const token = signAccessToken({ sub: 'user-1', email: 'a@b.com', role: 'customer' });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('user-1');
    expect(decoded.role).toBe('customer');
  });
});

describe('Password utils', () => {
  it('hashes and verifies a password', async () => {
    const hash = await hashPassword('SuperSecret123!');
    expect(await verifyPassword('SuperSecret123!', hash)).toBe(true);
    expect(await verifyPassword('WrongPassword', hash)).toBe(false);
  });
});

describe('Auth DTO validation', () => {
  it('rejects a short password', () => {
    const result = registerSchema.safeParse({ email: 'a@b.com', password: 'short' });
    expect(result.success).toBe(false);
  });

  it('accepts a valid registration payload', () => {
    const result = registerSchema.safeParse({ email: 'A@B.com', password: 'longenoughpassword' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.email).toBe('a@b.com');
  });
});
