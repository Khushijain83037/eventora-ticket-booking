/**
 * Hand-written test doubles for the auth service's collaborators.
 * They keep unit tests fast and independent of Postgres; database behaviour
 * is covered separately by integration tests against a real test database.
 */
import type { CreateUserData, UserRecord, UserRepository } from '../../src/auth/auth.types.js';
import type { PasswordHasher, TokenPayload, TokenService } from '../../src/auth/auth.types.js';

export class InMemoryUserRepository implements UserRepository {
  readonly users: UserRecord[] = [];
  private nextId = 1;

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.email === email) ?? null;
  }

  async create(data: CreateUserData): Promise<UserRecord> {
    const user: UserRecord = { id: this.nextId++, role: 'USER', createdAt: new Date(), ...data };
    this.users.push(user);
    return user;
  }
}

/** Reversible fake so tests can assert the stored value is not the plain password. */
export class FakePasswordHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    return `hashed:${password}`;
  }

  async verify(password: string, hash: string): Promise<boolean> {
    return hash === `hashed:${password}`;
  }
}

export class FakeTokenService implements TokenService {
  readonly signed: TokenPayload[] = [];

  sign(payload: TokenPayload): string {
    this.signed.push(payload);
    return `token-for-${payload.sub}-${payload.role}`;
  }
}
