import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadFilesSync } from '@graphql-tools/load-files';
import { mergeTypeDefs } from '@graphql-tools/merge';
import type { DocumentNode } from 'graphql';

const here = path.dirname(fileURLToPath(import.meta.url));
const schemaDir = path.resolve(here, '../schema');

/**
 * Carga y fusiona TODOS los archivos `*.graphql` de `src/schema`.
 * Agregar un esquema nuevo = soltar un archivo en esa carpeta; no hay que
 * tocar este loader ni el arranque del servidor.
 */
export const loadTypeDefs = (): DocumentNode => {
  const files = loadFilesSync(path.join(schemaDir, '**/*.graphql'));

  if (files.length === 0) {
    throw new Error(`No se encontraron esquemas .graphql en ${schemaDir}`);
  }

  return mergeTypeDefs(files);
};
