import { authRoutes } from '@routes/auth.routes';
import { CookiesRoutes } from '@routes/cookies.routes';
import { datasourceRoutes } from '@routes/datasource.routes';
import { healthCheckRoutes } from '@routes/health-check.routes';
import { municipalitiesRoutes } from '@routes/municipality.routes';
import ajvErrors from 'ajv-errors';
import fastify from 'fastify';
import fs from 'fs';
import yaml from 'js-yaml';
import config from './config/index';
import { registerPlugins } from './plugins/index';
import { CookiesPolicyRoutes } from './routes/cookies-policy.routes';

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
  ajv: {
    customOptions: {
      allErrors: true,
      strict: false,
    },
    plugins: [ajvErrors],
  },
});

(async () => {
  await registerPlugins(server);

  await server.register(authRoutes, { prefix: '/api' });
  await server.register(healthCheckRoutes, { prefix: '/api' });
  await server.register(municipalitiesRoutes, { prefix: '/api' });
  await server.register(CookiesPolicyRoutes, { prefix: '/api' });
  await server.register(CookiesRoutes, { prefix: '/api' });
  await server.register(datasourceRoutes, { prefix: '/api' });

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
