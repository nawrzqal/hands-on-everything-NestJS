import { registerAs } from '@nestjs/config';
import { z } from 'zod';

const rawEnvironmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().optional(),
  JWT_SECRET: z.string().optional(),
  JWT_ACCESS_TTL: z.string().optional(),
  JWT_EXPIRATION: z.string().optional(),
  JWT_REFRESH_SECRET: z.string().optional(),
  JWT_REFRESH_TTL: z.string().optional(),
  JWT_REFRESH_EXPIRATION: z.string().optional(),
  CORS_ALLOWED_ORIGINS: z.string().optional(),
  CORS_ORIGIN: z.string().optional(),
  BUSINESS_TIMEZONE: z.string().optional(),
  TIMEZONE: z.string().optional(),
  OTP_TTL_MINUTES: z.coerce.number().int().positive().default(10),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
  PASSWORD_RESET_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(15),
});

type RawEnvironmentVariables = z.infer<typeof rawEnvironmentSchema>;

export interface EnvironmentVariables {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  databaseUrl: string;
  jwtAccessSecret: string;
  jwtAccessTtl: string;
  jwtRefreshSecret: string;
  jwtRefreshTtl: string;
  corsAllowedOrigins: string[];
  timezone: string;
  otpTtlMinutes: number;
  otpMaxAttempts: number;
  passwordResetTokenTtlMinutes: number;
}

let cachedEnvironment: EnvironmentVariables | null = null;

function resolveRequiredString(
  primary: string | undefined,
  fallback: string | undefined,
  variableName: string,
): string {
  const resolved = primary ?? fallback;

  if (typeof resolved === 'string' && resolved.trim().length > 0) {
    return resolved.trim();
  }

  throw new Error(`${variableName} is required.`);
}

function parseAllowedOrigins(rawValue: string | undefined): string[] {
  const candidate = rawValue ?? '*';

  return candidate
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

function mapEnvironment(rawEnvironment: RawEnvironmentVariables): EnvironmentVariables {
  return {
    nodeEnv: rawEnvironment.NODE_ENV,
    port: rawEnvironment.PORT,
    databaseUrl: rawEnvironment.DATABASE_URL,
    jwtAccessSecret: resolveRequiredString(
      rawEnvironment.JWT_ACCESS_SECRET,
      rawEnvironment.JWT_SECRET,
      'JWT_ACCESS_SECRET or JWT_SECRET',
    ),
    jwtAccessTtl: resolveRequiredString(
      rawEnvironment.JWT_ACCESS_TTL,
      rawEnvironment.JWT_EXPIRATION,
      'JWT_ACCESS_TTL or JWT_EXPIRATION',
    ),
    jwtRefreshSecret: resolveRequiredString(
      rawEnvironment.JWT_REFRESH_SECRET,
      rawEnvironment.JWT_SECRET,
      'JWT_REFRESH_SECRET or JWT_SECRET',
    ),
    jwtRefreshTtl: resolveRequiredString(
      rawEnvironment.JWT_REFRESH_TTL,
      rawEnvironment.JWT_REFRESH_EXPIRATION,
      'JWT_REFRESH_TTL or JWT_REFRESH_EXPIRATION',
    ),
    corsAllowedOrigins: parseAllowedOrigins(
      rawEnvironment.CORS_ALLOWED_ORIGINS ?? rawEnvironment.CORS_ORIGIN,
    ),
    timezone: rawEnvironment.BUSINESS_TIMEZONE ?? rawEnvironment.TIMEZONE ?? 'UTC',
    otpTtlMinutes: rawEnvironment.OTP_TTL_MINUTES,
    otpMaxAttempts: rawEnvironment.OTP_MAX_ATTEMPTS,
    passwordResetTokenTtlMinutes: rawEnvironment.PASSWORD_RESET_TOKEN_TTL_MINUTES,
  };
}

function parseEnvironment(source: Record<string, unknown>): EnvironmentVariables {
  const rawEnvironment = rawEnvironmentSchema.parse(source);
  return mapEnvironment(rawEnvironment);
}

export function validateEnvironment(source: Record<string, unknown>): Record<string, unknown> {
  cachedEnvironment = parseEnvironment(source);
  return source;
}

export function getEnvironment(): EnvironmentVariables {
  if (cachedEnvironment === null) {
    cachedEnvironment = parseEnvironment(process.env);
  }

  return cachedEnvironment;
}

export default registerAs('app', () => {
  const environment = getEnvironment();

  return {
    nodeEnv: environment.nodeEnv,
    port: environment.port,
  };
});
