/** Contracts the auth service depends on; implementations live at the edges. */

export type Role = 'USER' | 'ADMIN';

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
}

/** What callers are allowed to see about a user. Never includes the hash. */
export type PublicUser = Pick<UserRecord, 'id' | 'name' | 'email' | 'role'>;

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: number): Promise<UserRecord | null>;
  create(data: CreateUserData): Promise<UserRecord>;
}

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  verify(password: string, hash: string): Promise<boolean>;
}

export interface TokenPayload {
  sub: number;
  role: Role;
}

export interface TokenService {
  sign(payload: TokenPayload): string;
  /** The payload of a valid, unexpired token; null for anything else. */
  verify(token: string): TokenPayload | null;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}
