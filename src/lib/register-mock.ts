import type { IMocks, IMockStore } from '@graphql-tools/mock';
import type { IResolvers } from '@graphql-tools/utils';

/**
 * Fabrica de resolvers que recibe el MockStore para implementar logica con
 * estado (leer/escribir entidades que persisten durante la vida del proceso).
 */
export type ResolversFactory = (store: IMockStore) => IResolvers;

/**
 * Contrato que expone cada dominio (cada archivo *.mocks.ts).
 *
 * - `mocks`: como generar valores realistas por tipo/campo (con Faker).
 * - `resolvers`: operaciones con estado (Query/Mutation) sobre el store.
 *
 * Ambos son opcionales: un dominio puede aportar solo mocks de tipos y dejar
 * que GraphQL Tools resuelva las queries automaticamente.
 */
export interface DomainModule {
  readonly mocks?: IMocks;
  readonly resolvers?: ResolversFactory;
}

/**
 * Helper de identidad que aporta autocompletado y verificacion de tipos al
 * declarar un dominio. Uso: `export default defineDomain({ mocks, resolvers })`.
 */
export const defineDomain = (domain: DomainModule): DomainModule => domain;
