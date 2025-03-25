import fastify from 'fastify';
import './types/fastify.d.ts';
import fs from 'fs';
import yaml from 'js-yaml';
import { registerPlugins } from './plugins/index';
import config from './config/index';
import { routes as dummyRoutes } from './routes/dummy.ts';
import { authRoutes } from './routes/auth.routes.ts';

const server = fastify({
  logger: {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true, // Adds color to the logs
        translateTime: 'HH:MM:ss.l', // Human-readable timestamp
        ignore: 'pid,hostname', // Removes unnecessary fields
      },
    },
  },
});

(async () => {
  await registerPlugins(server);

  await server.register(dummyRoutes, { prefix: '/api' });
  await server.register(authRoutes, { prefix: '/api' });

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
