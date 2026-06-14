import { faker } from '@faker-js/faker';

import { requirePermission, type GraphQLContext } from '../auth/context';
import { defineDomain } from '../lib/register-mock';
import { requireId } from '../lib/validate';

interface CreateProductInput {
  name: string;
  price: number;
  stock?: number;
}

interface UpdateProductInput {
  name?: string;
  price?: number;
  stock?: number;
}

const stripUndefined = <T extends object>(input: T): Partial<T> =>
  Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)) as Partial<T>;

export default defineDomain({
  mocks: {
    Product: () => ({
      name: faker.commerce.productName(),
      description: faker.commerce.productDescription(),
      price: Number(faker.commerce.price()),
      currency: faker.finance.currencyCode(),
      inStock: faker.datatype.boolean(),
      stock: faker.number.int({ min: 0, max: 500 }),
      tags: faker.helpers.arrayElements(['nuevo', 'oferta', 'popular', 'limitado', 'eco'], {
        min: 1,
        max: 3,
      }),
      createdAt: faker.date.recent().toISOString(),
    }),
  },
  resolvers: (store) => ({
    Query: {
      product: (_root, { id }: { id: string }, context: GraphQLContext) => {
        requirePermission(context, 'product:read');
        return store.get('Product', requireId(id, 'un producto'));
      },
      products: (_root, { limit }: { limit: number }, context: GraphQLContext) => {
        requirePermission(context, 'product:read');
        return Array.from({ length: limit }, () => store.get('Product', faker.string.uuid()));
      },
    },
    Mutation: {
      createProduct: (_root, { input }: { input: CreateProductInput }, context: GraphQLContext) => {
        requirePermission(context, 'product:create');
        const id = faker.string.uuid();
        store.set('Product', id, {
          ...input,
          inStock: (input.stock ?? 0) > 0,
        });
        return store.get('Product', id);
      },
      updateProduct: (
        _root,
        { id, input }: { id: string; input: UpdateProductInput },
        context: GraphQLContext,
      ) => {
        requirePermission(context, 'product:update');
        const productId = requireId(id, 'un producto');
        store.set('Product', productId, stripUndefined(input));
        return store.get('Product', productId);
      },
      deleteProduct: (_root, { id }: { id: string }, context: GraphQLContext) => {
        requirePermission(context, 'product:delete');
        requireId(id, 'un producto');
        return true;
      },
    },
  }),
});
