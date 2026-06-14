import process from 'node:process';

export interface AppConfig {
  readonly port: number;
  readonly host: string;
  /** Si se define, Faker genera siempre los mismos datos (util en tests). */
  readonly fakerSeed?: number;
  /** Secreto para firmar los JWT. Cambialo en cualquier entorno real. */
  readonly jwtSecret: string;
  /** Vigencia del access token, en segundos. */
  readonly accessTokenTtlSeconds: number;
  /** Vigencia del refresh token, en segundos. */
  readonly refreshTokenTtlSeconds: number;
}

const parsePositiveInt = (raw: string | undefined, fallback: number): number => {
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : fallback;
};

const parseSeed = (raw: string | undefined): number | undefined => {
  if (!raw) {
    return undefined;
  }
  const seed = Number(raw);
  return Number.isFinite(seed) ? seed : undefined;
};

export const config: AppConfig = {
  port: Number(process.env.PORT ?? 4000),
  host: process.env.HOST ?? '0.0.0.0',
  fakerSeed: parseSeed(process.env.FAKER_SEED),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-mock-secret-change-me',
  accessTokenTtlSeconds: parsePositiveInt(process.env.ACCESS_TOKEN_TTL_SECONDS, 900),
  refreshTokenTtlSeconds: parsePositiveInt(process.env.REFRESH_TOKEN_TTL_SECONDS, 604_800),
};
