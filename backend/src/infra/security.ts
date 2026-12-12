import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import type { PasswordHasher, Role, TokenPayload, TokenService } from '../auth/auth.types.js';

export class BcryptHasher implements PasswordHasher {
  constructor(private readonly cost: number) {}

  hash(password: string): Promise<string> {
    return bcrypt.hash(password, this.cost);
  }

  verify(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}

const ALGORITHM = 'HS256';
const ROLES: readonly Role[] = ['USER', 'ADMIN'];

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  sign({ sub, role }: TokenPayload): string {
    return jwt.sign({ role }, this.secret, {
      algorithm: ALGORITHM,
      subject: String(sub),
      expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  verify(token: string): TokenPayload | null {
    try {
      // Pinning the algorithm refuses "none" and algorithm-swap tokens.
      const payload = jwt.verify(token, this.secret, { algorithms: [ALGORITHM] });
      if (typeof payload === 'string') return null;
      const sub = Number(payload.sub);
      const role = payload.role as Role;
      if (!Number.isSafeInteger(sub) || sub < 1 || !ROLES.includes(role)) return null;
      return { sub, role };
    } catch {
      return null;
    }
  }
}
