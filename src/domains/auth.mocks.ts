import { GraphQLError } from 'graphql';

import { findAccountByCredentials, findAccountById } from '../auth/accounts';
import { requireAuth, type GraphQLContext } from '../auth/context';
import { permissionsForRole } from '../auth/permissions';
import { issueAuthPayload, verifyRefreshToken } from '../auth/tokens';
import { defineDomain } from '../lib/register-mock';

interface LoginInput {
  email: string;
  password: string;
}

const invalidCredentials = (): never => {
  throw new GraphQLError('Credenciales invalidas.', {
    extensions: { code: 'UNAUTHENTICATED' },
  });
};

export default defineDomain({
  resolvers: () => ({
    Query: {
      me: (_root, _args, context: GraphQLContext) => {
        const viewer = requireAuth(context);
        const account = findAccountById(viewer.id);

        if (!account) {
          return invalidCredentials();
        }

        return {
          id: account.id,
          email: account.email,
          name: account.name,
          role: account.role,
          permissions: permissionsForRole(account.role),
        };
      },
    },
    Mutation: {
      login: async (_root, { input }: { input: LoginInput }) => {
        const account = findAccountByCredentials(input.email, input.password);

        if (!account) {
          return invalidCredentials();
        }

        return issueAuthPayload(account);
      },
      refreshToken: async (_root, { refreshToken }: { refreshToken: string }) => {
        const { sub } = await verifyRefreshToken(refreshToken);
        const account = findAccountById(sub);

        if (!account) {
          throw new GraphQLError('Refresh token invalido.', {
            extensions: { code: 'UNAUTHENTICATED' },
          });
        }

        return issueAuthPayload(account);
      },
    },
  }),
});
