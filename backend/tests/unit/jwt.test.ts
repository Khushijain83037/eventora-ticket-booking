import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { JwtTokenService } from '../../src/infra/security.js';

const SECRET = 'a'.repeat(48);
const service = new JwtTokenService(SECRET, '1h');

describe('JwtTokenService', () => {
  it('signs a token it can verify', () => {
    const token = service.sign({ sub: 7, role: 'ADMIN' });

    expect(service.verify(token)).toEqual({ sub: 7, role: 'ADMIN' });
  });

  it('refuses a token signed with another secret', () => {
    const token = new JwtTokenService('b'.repeat(48), '1h').sign({ sub: 7, role: 'USER' });

    expect(service.verify(token)).toBeNull();
  });

  it('refuses an expired token', () => {
    const token = jwt.sign({ role: 'USER' }, SECRET, { subject: '7', expiresIn: -10 });

    expect(service.verify(token)).toBeNull();
  });

  it('refuses an unsigned "none" token', () => {
    const token = jwt.sign({ role: 'ADMIN', sub: '7' }, '', { algorithm: 'none' });

    expect(service.verify(token)).toBeNull();
  });

  it('refuses a token with an unknown role or a bad subject', () => {
    expect(service.verify(jwt.sign({ role: 'ROOT' }, SECRET, { subject: '7' }))).toBeNull();
    expect(service.verify(jwt.sign({ role: 'USER' }, SECRET, { subject: 'abc' }))).toBeNull();
  });

  it('refuses garbage', () => {
    expect(service.verify('not-a-token')).toBeNull();
  });
});
