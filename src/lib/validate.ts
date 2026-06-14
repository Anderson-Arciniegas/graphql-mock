import { GraphQLError } from 'graphql';

/**
 * Garantiza que un argumento `id` venga informado y no sea una cadena vacia.
 *
 * `ID!` en el esquema ya impide omitir el argumento o enviarlo `null`, pero el
 * scalar ID acepta la cadena vacia (`""`). Este helper cierra ese hueco y
 * devuelve un error de entrada claro (`BAD_USER_INPUT`).
 */
export const requireId = (id: unknown, resourceName = 'el recurso'): string => {
  if (typeof id !== 'string' || id.trim() === '') {
    throw new GraphQLError(`El argumento "id" es obligatorio para consultar ${resourceName}.`, {
      extensions: { code: 'BAD_USER_INPUT' },
    });
  }

  return id;
};
