import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.js';

const valid = {
  DATABASE_URL: 'postgresql://app:pw@localhost:5432/ticketing',
  JWT_SECRET: 'x'.repeat(48),
};

describe('loadConfig', () => {
  it('reads settings with safe defaults', () => {
    const config = loadConfig({ ...valid, FRONTEND_ORIGIN: 'http://localhost:5173, https://eventora.example' });

    expect(config).toMatchObject({ env: 'development', port: 3000, jwtExpiresIn: '1h', bcryptCost: 12 });
    expect(config.corsOrigins).toEqual(['http://localhost:5173', 'https://eventora.example']);
  });

  it.each([
    ['a missing database URL', { DATABASE_URL: undefined }],
    ['a short JWT secret', { JWT_SECRET: 'short' }],
    ['the placeholder JWT secret', { JWT_SECRET: `CHANGE_ME${'x'.repeat(40)}` }],
    ['a weak bcrypt cost in production', { NODE_ENV: 'production', BCRYPT_COST: '4' }],
    ['an unreadable token lifetime', { JWT_EXPIRES_IN: 'forever' }],
  ])('refuses to start with %s', (_label, change) => {
    expect(() => loadConfig({ ...valid, ...change })).toThrow(/Invalid environment settings/);
  });

  it('never puts a secret value in the error', () => {
    try {
      loadConfig({ ...valid, JWT_SECRET: 'tiny-secret' });
    } catch (err) {
      expect(String(err)).not.toContain('tiny-secret');
    }
  });
});
