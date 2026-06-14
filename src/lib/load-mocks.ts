import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { mergeResolvers } from '@graphql-tools/merge';
import type { IMocks, IMockStore } from '@graphql-tools/mock';
import type { IResolvers } from '@graphql-tools/utils';

import type { DomainModule, ResolversFactory } from './register-mock';

const here = path.dirname(fileURLToPath(import.meta.url));
const domainsDir = path.resolve(here, '../domains');

export interface LoadedDomains {
  readonly mocks: IMocks;
  readonly resolvers: ResolversFactory;
}

const isDomainFile = (file: string): boolean =>
  file.endsWith('.mocks.ts') || file.endsWith('.mocks.js');

/**
 * Descubre e importa todos los modulos de dominio (`*.mocks.ts` en
 * `src/domains`), fusiona sus `mocks` en un unico objeto y combina sus
 * fabricas de `resolvers` en una sola que recibe el MockStore.
 *
 * Para agregar un endpoint nuevo basta crear su `.graphql` y su `.mocks.ts`;
 * ambos se cargan automaticamente aqui.
 */
export const loadDomains = async (): Promise<LoadedDomains> => {
  const files = readdirSync(domainsDir).filter(isDomainFile).sort();

  const domains: DomainModule[] = [];
  for (const file of files) {
    const moduleUrl = pathToFileURL(path.join(domainsDir, file)).href;
    const imported = (await import(moduleUrl)) as { default?: DomainModule } & DomainModule;
    domains.push(imported.default ?? imported);
  }

  const mocks: IMocks = Object.assign({}, ...domains.map((domain) => domain.mocks ?? {}));

  const resolverFactories = domains
    .map((domain) => domain.resolvers)
    .filter((factory): factory is ResolversFactory => typeof factory === 'function');

  const resolvers: ResolversFactory = (store: IMockStore): IResolvers =>
    mergeResolvers(resolverFactories.map((factory) => factory(store)));

  return { mocks, resolvers };
};
