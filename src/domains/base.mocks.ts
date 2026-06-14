import { faker } from '@faker-js/faker';

import { defineDomain } from '../lib/register-mock';

/**
 * Mocks transversales: scalars personalizados y operaciones del esquema base.
 * El mock de `DateTime` asegura que cualquier campo de ese tipo en CUALQUIER
 * dominio se rellene con una fecha ISO valida.
 */
export default defineDomain({
  mocks: {
    DateTime: () => faker.date.recent().toISOString(),
  },
  resolvers: () => ({
    Query: {
      health: () => 'ok',
    },
    Mutation: {
      ping: () => true,
    },
  }),
});
