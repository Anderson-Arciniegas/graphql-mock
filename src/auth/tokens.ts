import { GraphQLError } from 'graphql';
import { SignJWT, jwtVerify } from 'jose';

import { config } from '../config';
import type { Account } from './accounts';
import { permissionsForRole, type Permission, type Role } from './permissions';

const secret = new TextEncoder().encode(config.jwtSecret);
const ALG = 'HS256';

type TokenType = 'access' | 'refresh';

export interface AccessTokenClaims {
  sub: string;
  email: string;
  role: Role;
  permissions: Permission[];
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  permissions: Permission[];
}

export interface AuthPayload {
  tokenType: 'Bearer';
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: AuthUser;
}

const toAuthUser = (account: Account): AuthUser => ({
  id: account.id,
  email: account.email,
  name: account.name,
  role: account.role,
  permissions: permissionsForRole(account.role),
});

const signToken = (account: Account, type: TokenType, ttlSeconds: number): Promise<string> => {
  const now = Math.floor(Date.now() / 1000);

  return new SignJWT({
    type,
    email: account.email,
    role: account.role,
    permissions: permissionsForRole(account.role),
  })
    .setProtectedHeader({ alg: ALG })
    .setSubject(account.id)
    .setIssuedAt(now)
    .setExpirationTime(now + ttlSeconds)
    .sign(secret);
};

/** Genera el par de tokens + datos del usuario para una cuenta valida. */
export const issueAuthPayload = async (account: Account): Promise<AuthPayload> => {
  const [accessToken, refreshToken] = await Promise.all([
    signToken(account, 'access', config.accessTokenTtlSeconds),
    signToken(account, 'refresh', config.refreshTokenTtlSeconds),
  ]);

  return {
    tokenType: 'Bearer',
    accessToken,
    refreshToken,
    expiresIn: config.accessTokenTtlSeconds,
    user: toAuthUser(account),
  };
};

/** Verifica un access token y devuelve sus claims. Lanza si es invalido/expirado. */
export const verifyAccessToken = async (token: string): Promise<AccessTokenClaims> => {
  const { payload } = await jwtVerify(token, secret);

  if (payload.type !== 'access') {
    throw new GraphQLError('El token recibido no es un access token.', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }

  return {
    sub: String(payload.sub),
    email: String(payload.email),
    role: payload.role as Role,
    permissions: (payload.permissions as Permission[]) ?? [],
  };
};

/** Verifica un refresh token. Lanza un error GraphQL claro si no es valido. */
export const verifyRefreshToken = async (token: string): Promise<{ sub: string }> => {
  try {
    const { payload } = await jwtVerify(token, secret);

    if (payload.type !== 'refresh') {
      throw new GraphQLError('El token recibido no es un refresh token.', {
        extensions: { code: 'UNAUTHENTICATED' },
      });
    }

    return { sub: String(payload.sub) };
  } catch (error) {
    if (error instanceof GraphQLError) {
      throw error;
    }
    throw new GraphQLError('Refresh token invalido o expirado.', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
};
