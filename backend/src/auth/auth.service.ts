import { ConflictError, UnauthorizedError } from '../shared/errors.js';
import { parseInput } from '../shared/validation.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import type { AuthResult, PasswordHasher, PublicUser, TokenService, UserRecord, UserRepository } from './auth.types.js';

/** One message for every login failure, so responses don't reveal which emails exist. */
const INVALID_CREDENTIALS = 'Invalid email or password';

/** Registers users and logs them in. Knows nothing about HTTP or the database. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async register(input: unknown): Promise<AuthResult> {
    const { name, email, password } = parseInput(registerSchema, input, 'Registration details are invalid');

    if (await this.users.findByEmail(email)) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await this.hasher.hash(password);
    const user = await this.users.create({ name, email, passwordHash });
    return this.issue(user);
  }

  async login(input: unknown): Promise<AuthResult> {
    const { email, password } = parseInput(loginSchema, input, 'Email and password are required');

    const user = await this.users.findByEmail(email);
    if (!user || !(await this.hasher.verify(password, user.passwordHash))) {
      throw new UnauthorizedError(INVALID_CREDENTIALS);
    }
    return this.issue(user);
  }

  private issue(user: UserRecord): AuthResult {
    return { user: toPublicUser(user), token: this.tokens.sign({ sub: user.id, role: user.role }) };
  }
}

export function toPublicUser({ id, name, email, role }: UserRecord): PublicUser {
  return { id, name, email, role };
}
