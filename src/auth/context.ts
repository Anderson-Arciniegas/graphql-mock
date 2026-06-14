import { GraphQLError } from 'graphql';
import type { YogaInitialContext } from 'graphql-yoga';

import type { Permission, Role } from './permissions';
import { verifyAccessToken } from './tokens';

export interface Viewer {
  id: string;
  email: string;
  role: Role;
  permissions: Permission[];
}

export interface GraphQLContext {
  /** Usuario autenticado (null si no hay Bearer token valido). */
  viewer: Viewer | null;
}

/**
 * Factory de contexto de Yoga. Lee el header `Authorization: Bearer <token>`,
 * verifica el access token y expone `viewer`. Nunca lanza: si el token falta o
 * es invalido, deja `viewer` en null y son los resolvers quienes deciden si
 * exigen autenticacion.
 */
export const buildContext = async ({ request }: YogaInitialContext): Promise<GraphQLContext> => {
  const header = request.headers.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return { viewer: null };
  }

  try {
    const claims = await verifyAccessToken(token);
    return {
      viewer: {
        id: claims.sub,
        email: claims.email,
        role: claims.role,
        permissions: claims.permissions,
      },
    };
  } catch {
    return { viewer: null };
  }
};

/** Exige un usuario autenticado. Lanza UNAUTHENTICATED si no lo hay. */
export const requireAuth = (context: GraphQLContext): Viewer => {
  if (!context.viewer) {
    throw new GraphQLError(
      'No autenticado. Envia un access token valido en el header "Authorization: Bearer <token>".',
      { extensions: { code: 'UNAUTHENTICATED' } },
    );
  }

  return context.viewer;
};

/** Exige un usuario autenticado que ademas tenga el permiso indicado. */
export const requirePermission = (context: GraphQLContext, permission: Permission): Viewer => {
  const viewer = requireAuth(context);

  if (!viewer.permissions.includes(permission)) {
    throw new GraphQLError(`No autorizado. Tu rol "${viewer.role}" no tiene el permiso "${permission}".`, {
      extensions: { code: 'FORBIDDEN', requiredPermission: permission },
    });
  }

  return viewer;
};
