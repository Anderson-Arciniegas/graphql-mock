import { createServer as createHttpServer } from 'node:http';
import process from 'node:process';

import { config } from './config';
import { createServer } from './server';

const main = async (): Promise<void> => {
  const yoga = await createServer();
  const httpServer = createHttpServer(yoga);

  httpServer.listen(config.port, config.host, () => {
    const url = `http://localhost:${config.port}${yoga.graphqlEndpoint}`;
    console.log(`Mock GraphQL listo. GraphiQL disponible en ${url}`);
  });
};

main().catch((error: unknown) => {
  console.error('No se pudo iniciar el servidor mock:', error);
  process.exitCode = 1;
});
