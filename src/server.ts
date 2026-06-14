import { faker } from '@faker-js/faker';
import { addMocksToSchema, createMockStore } from '@graphql-tools/mock';
import { makeExecutableSchema } from '@graphql-tools/schema';
import type { GraphQLSchema } from 'graphql';
import { createYoga, type YogaServerInstance } from 'graphql-yoga';

import { buildContext, type GraphQLContext } from './auth/context';
import { config } from './config';
import { loadDomains } from './lib/load-mocks';
import { loadTypeDefs } from './lib/load-schema';

/**
 * Construye el schema ejecutable a partir del SDL y le aplica el mocking con
 * estado: un `MockStore` cachea las entidades, de modo que un mismo `id`
 * devuelve siempre los mismos datos y las mutations persisten en memoria.
 */
export const buildMockedSchema = async (): Promise<GraphQLSchema> => {
  if (config.fakerSeed !== undefined) {
    faker.seed(config.fakerSeed);
  }

  const typeDefs = loadTypeDefs();
  const { mocks, resolvers } = await loadDomains();

  const schema = makeExecutableSchema({ typeDefs });
  const store = createMockStore({ schema, mocks });

  return addMocksToSchema({
    schema,
    store,
    mocks,
    resolvers,
    preserveResolvers: false,
  });
};

export const createServer = async (): Promise<YogaServerInstance<object, GraphQLContext>> => {
  const schema = await buildMockedSchema();

  return createYoga<object, GraphQLContext>({
    schema,
    context: buildContext,
    graphiql: {
      title: 'Mock GraphQL API',
    },
  });
};
