import fastify from 'fastify';
import fs from 'fs';
import yaml from 'js-yaml';
import { healthCheckRoutes } from '@routes/health-check.routes';
import { authRoutes } from '@routes/auth.routes';
import { registerPlugins } from './plugins/index';
import { routes as dummyRoutes } from './routes/dummy';
import config from './config/index';

const server = fastify({
  logger: {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss',
        ignore: 'pid,hostname',
      },
    },
  },
});

(async () => {
  await registerPlugins(server);

  await server.register(dummyRoutes, { prefix: '/api' });
  await server.register(authRoutes, { prefix: '/api' });
  await server.register(healthCheckRoutes, { prefix: '/api' });
  
  if(!process.argv[3]) {
    config();
  }

  // Fastify API Documentation File Generation
  server.ready((err) => {
    if (err) throw err;

    const swaggerData = server.swagger();

    fs.writeFileSync('./api_documentation.yml', yaml.dump(swaggerData));
  });

  try {
    await server.listen({ port: parseInt(process.env.PORT as string, 10), host: '0.0.0.0' });
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
})();

export default server;
