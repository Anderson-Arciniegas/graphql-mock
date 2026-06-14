import { faker } from '@faker-js/faker';

import { requirePermission, type GraphQLContext } from '../auth/context';
import { defineDomain } from '../lib/register-mock';
import { requireId } from '../lib/validate';

type UserRole = 'ADMIN' | 'EDITOR' | 'VIEWER';

interface CreateUserInput {
  name: string;
  email: string;
  role?: UserRole;
}

interface UpdateUserInput {
  name?: string;
  email?: string;
  role?: UserRole;
  isActive?: boolean;
}

/** Elimina claves undefined para no sobreescribir datos del store al actualizar. */
const stripUndefined = <T extends object>(input: T): Partial<T> =>
  Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)) as Partial<T>;

export default defineDomain({
  mocks: {
    User: () => ({
      name: faker.person.fullName(),
      email: faker.internet.email().toLowerCase(),
      role: faker.helpers.arrayElement<UserRole>(['ADMIN', 'EDITOR', 'VIEWER']),
      avatarUrl: faker.image.avatar(),
      bio: faker.person.bio(),
      isActive: faker.datatype.boolean(),
      createdAt: faker.date.past().toISOString(),
    }),
  },
  resolvers: (store) => ({
    Query: {
      user: (_root, { id }: { id: string }, context: GraphQLContext) => {
        requirePermission(context, 'user:read');
        return store.get('User', requireId(id, 'un usuario'));
      },
      users: (_root, { limit }: { limit: number }, context: GraphQLContext) => {
        requirePermission(context, 'user:read');
        return Array.from({ length: limit }, () => store.get('User', faker.string.uuid()));
      },
    },
    Mutation: {
      createUser: (_root, { input }: { input: CreateUserInput }, context: GraphQLContext) => {
        requirePermission(context, 'user:create');
        const id = faker.string.uuid();
        store.set('User', id, { ...input });
        return store.get('User', id);
      },
      updateUser: (
        _root,
        { id, input }: { id: string; input: UpdateUserInput },
        context: GraphQLContext,
      ) => {
        requirePermission(context, 'user:update');
        const userId = requireId(id, 'un usuario');
        store.set('User', userId, stripUndefined(input));
        return store.get('User', userId);
      },
      deleteUser: (_root, { id }: { id: string }, context: GraphQLContext) => {
        requirePermission(context, 'user:delete');
        requireId(id, 'un usuario');
        return true;
      },
    },
  }),
});
