export interface RegistrationForm {
  name: string;
  email: string;
  password: string;
  confirm: string;
}

export type RegistrationErrors = Partial<Record<keyof RegistrationForm, string>>;

/** bcrypt, used by the API, reads only the first 72 bytes of a password. */
const MAX_PASSWORD_BYTES = 72;

/** Mirrors the API's rules so most mistakes are caught before a request is sent. */
export function validateRegistration({ name, email, password, confirm }: RegistrationForm): RegistrationErrors {
  const errors: RegistrationErrors = {};
  if (!name.trim()) errors.name = 'Enter your name';
  else if (name.trim().length > 100) errors.name = 'Use at most 100 characters';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Enter a valid email address';
  if (password.length < 8) errors.password = 'Use at least 8 characters';
  else if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) errors.password = 'Password is too long';
  if (!confirm) errors.confirm = 'Type your password again';
  else if (confirm !== password) errors.confirm = "Passwords don't match";
  return errors;
}
