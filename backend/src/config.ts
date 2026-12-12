import { z } from 'zod';

/** Reads and checks the environment once at startup, so a bad setting stops the server instead of weakening it. */
const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
    DATABASE_URL: z.string().startsWith('postgresql://', { error: 'DATABASE_URL must be a postgresql:// URL' }),
    JWT_SECRET: z.string().min(32, { error: 'JWT_SECRET must be at least 32 characters' }),
    JWT_EXPIRES_IN: z
      .string()
      .regex(/^\d+[smhd]$/, { error: 'JWT_EXPIRES_IN must look like 15m, 1h or 1d' })
      .default('1h'),
    BCRYPT_COST: z.coerce.number().int().min(4).max(15).default(12),
    FRONTEND_ORIGIN: z.string().min(1).default('http://localhost:5173'),
    TRUST_PROXY: z.string().optional(),
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.BCRYPT_COST >= 10, {
    error: 'BCRYPT_COST must be at least 10 in production',
    path: ['BCRYPT_COST'],
  })
  .refine((env) => !env.JWT_SECRET.includes('CHANGE_ME'), { error: 'Set a real JWT_SECRET', path: ['JWT_SECRET'] });

export interface Config {
  env: 'development' | 'test' | 'production';
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptCost: number;
  corsOrigins: string[];
  trustProxy?: boolean | number | string;
}

export function loadConfig(source: NodeJS.ProcessEnv): Config {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    // Names the setting, never its value: values can be secrets.
    const problems = result.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment settings:\n${problems}`);
  }
  const env = result.data;
  return {
    env: env.NODE_ENV,
    port: env.PORT,
    databaseUrl: env.DATABASE_URL,
    jwtSecret: env.JWT_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN,
    bcryptCost: env.BCRYPT_COST,
    corsOrigins: env.FRONTEND_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean),
    trustProxy: parseTrustProxy(env.TRUST_PROXY),
  };
}

function parseTrustProxy(value: string | undefined): boolean | number | string | undefined {
  if (value === undefined || value === '') return undefined;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return /^\d+$/.test(value) ? Number(value) : value;
}
