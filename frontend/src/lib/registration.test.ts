import { describe, expect, it } from 'vitest';
import { validateRegistration } from './registration';

const valid = { name: 'Asha Rao', email: 'asha@example.test', password: 'correct horse', confirm: 'correct horse' };

describe('validateRegistration', () => {
  it('accepts a complete form', () => {
    expect(validateRegistration(valid)).toEqual({});
  });

  it('asks to repeat the password, and for the two to match', () => {
    expect(validateRegistration({ ...valid, confirm: '' }).confirm).toBe('Type your password again');
    expect(validateRegistration({ ...valid, confirm: 'correct horse!' }).confirm).toBe("Passwords don't match");
  });

  it('checks name, email and password length like the API', () => {
    const errors = validateRegistration({ name: ' ', email: 'asha@', password: 'short', confirm: 'short' });
    expect(errors).toEqual({ name: 'Enter your name', email: 'Enter a valid email address', password: 'Use at least 8 characters' });
    expect(validateRegistration({ ...valid, name: 'a'.repeat(101) }).name).toBe('Use at most 100 characters');
  });

  it('measures the password limit in bytes, as bcrypt does', () => {
    const emoji = '😀'.repeat(19); // 19 characters, 76 bytes
    expect(validateRegistration({ ...valid, password: emoji, confirm: emoji }).password).toBe('Password is too long');
  });
});
