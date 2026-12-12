import { beforeEach, describe, expect, it } from 'vitest';
import { AuthService } from '../../src/auth/auth.service.js';
import { ConflictError, UnauthorizedError, ValidationError } from '../../src/shared/errors.js';
import { FakePasswordHasher, FakeTokenService, InMemoryUserRepository } from '../support/fakes.js';

describe('AuthService', () => {
  let users: InMemoryUserRepository;
  let tokens: FakeTokenService;
  let auth: AuthService;

  const valid = { name: 'Asha Rao', email: 'asha@example.com', password: 'correct-horse-9' };

  beforeEach(() => {
    users = new InMemoryUserRepository();
    tokens = new FakeTokenService();
    auth = new AuthService(users, new FakePasswordHasher(), tokens);
  });

  describe('register', () => {
    it('creates a normal user and returns a token', async () => {
      const result = await auth.register(valid);

      expect(result.user).toEqual({ id: 1, name: 'Asha Rao', email: 'asha@example.com', role: 'USER' });
      expect(result.token).toBe('token-for-1-USER');
    });

    it('never returns the password hash', async () => {
      const result = await auth.register(valid);

      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('stores a hash, not the plain password', async () => {
      await auth.register(valid);

      expect(users.users[0]?.passwordHash).toBe('hashed:correct-horse-9');
    });

    it('ignores a role sent in the request, so nobody can register as admin', async () => {
      const result = await auth.register({ ...valid, role: 'ADMIN' });

      expect(result.user.role).toBe('USER');
      expect(users.users[0]?.role).toBe('USER');
    });

    it('trims and lower-cases the email', async () => {
      const result = await auth.register({ ...valid, email: '  Asha@Example.COM ' });

      expect(result.user.email).toBe('asha@example.com');
    });

    it('rejects an email that is already registered, whatever its case', async () => {
      await auth.register(valid);

      await expect(auth.register({ ...valid, email: 'ASHA@example.com' })).rejects.toThrow(ConflictError);
    });

    it.each([
      ['a missing name', { ...valid, name: '' }],
      ['a blank name', { ...valid, name: '   ' }],
      ['an invalid email', { ...valid, email: 'not-an-email' }],
      ['a password shorter than 8 characters', { ...valid, password: 'short' }],
      ['a non-string password', { ...valid, password: 12345678 }],
      // bcrypt reads only 72 bytes: 19 emoji are 19 characters but 76 bytes.
      ['a password longer than 72 bytes', { ...valid, password: '😀'.repeat(19) }],
      ['no body at all', undefined],
    ])('rejects %s', async (_label, input) => {
      await expect(auth.register(input)).rejects.toThrow(ValidationError);
      expect(users.users).toHaveLength(0);
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await auth.register(valid);
    });

    it('returns the user and a token for the right password', async () => {
      const result = await auth.login({ email: 'asha@example.com', password: 'correct-horse-9' });

      expect(result.user).toEqual({ id: 1, name: 'Asha Rao', email: 'asha@example.com', role: 'USER' });
      expect(result.token).toBe('token-for-1-USER');
    });

    it('accepts the email in any case', async () => {
      const result = await auth.login({ email: ' ASHA@example.com', password: 'correct-horse-9' });

      expect(result.user.id).toBe(1);
    });

    it('rejects a wrong password', async () => {
      await expect(auth.login({ email: 'asha@example.com', password: 'wrong-password' })).rejects.toThrow(
        UnauthorizedError,
      );
    });

    it('gives the same error for an unknown email, so accounts cannot be discovered', async () => {
      const wrongPassword = auth.login({ email: 'asha@example.com', password: 'wrong-password' });
      const unknownEmail = auth.login({ email: 'nobody@example.com', password: 'whatever-123' });

      await expect(wrongPassword).rejects.toThrow('Invalid email or password');
      await expect(unknownEmail).rejects.toThrow('Invalid email or password');
    });

    it('rejects a request without credentials as invalid input', async () => {
      await expect(auth.login({})).rejects.toThrow(ValidationError);
    });
  });
});
