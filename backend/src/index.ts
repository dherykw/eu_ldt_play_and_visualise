import fastify from 'fastify';
import fs from 'fs';
import yaml from 'js-yaml';
import { registerPlugins } from './plugins/index';
import { routes as dummyRoutes } from './routes/dummy';
import config from './config/index';
import { healthCheckRoutes } from '@routes/health-check.routes';

const server = fastify({ logger: true });

(async () => {
  await registerPlugins(server);

  await server.register(dummyRoutes, { prefix: '/api' });
  await server.register(healthCheckRoutes, { prefix: '/api' });

  config();

  // Fastify API Documentation File Generation
  server.ready((err) => {
    if (err) throw err;

    const swaggerData = server.swagger();

    fs.writeFileSync('./api_documentation.yml', yaml.dump(swaggerData));
  });

  try {
    await server.listen({ port: parseInt(process.env.PORT as string, 10) });
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
})();

export default server;
