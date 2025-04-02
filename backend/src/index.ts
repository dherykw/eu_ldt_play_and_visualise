import fastify from 'fastify';
import fs from 'fs';
import yaml from 'js-yaml';
import config from './config/index';
import { registerPlugins } from './plugins/index.ts';
import { CookiesPolicyRoutes } from './routes/cookies-policy.routes.ts';
import { routes as dummyRoutes } from './routes/dummy.ts';

const createServer = async () => {
  const server = fastify({ logger: true });

  await registerPlugins(server);

  await server.register(dummyRoutes, { prefix: '/api' });
  await server.register(CookiesPolicyRoutes, { prefix: '/api' });

  config(server);

  // Fastify API Documentation File Generation
  server.ready((err) => {
    if (err) throw err;

    const swaggerData = server.swagger();

    fs.writeFileSync('./api_documentation.yml', yaml.dump(swaggerData));
    console.log('OpenAPI YAML generado con éxito');
  });

  try {
    await server.listen({ port: 3000 });
    console.log('Servidor listo en http://localhost:3000');
  } catch (err) {
    server.log.error(err);
    // process.exit(1);
  }

  return server;
};

export default createServer();
