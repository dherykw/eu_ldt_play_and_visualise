import fastify from 'fastify';
import fs from 'fs';
import yaml from 'js-yaml';
import { registerPlugins } from './plugins/index.ts';
import { routes as dummyRoutes } from './routes/dummy.ts';
import config from './config/index';
import { healthCheckRoutes } from '@routes/health-check.routes';

const server = fastify({ logger: true });

(async () => {
  await registerPlugins(server);

  await server.register(dummyRoutes, { prefix: '/api' });
  await server.register(healthCheckRoutes, { prefix: '/api' });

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
    process.exit(1);
  }
})();

export default server;
