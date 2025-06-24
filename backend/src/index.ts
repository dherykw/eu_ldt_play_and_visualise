import ajvErrors from 'ajv-errors';
import fastify from 'fastify';
import fs from 'fs';
import yaml from 'js-yaml';
import { authRoutes } from '@routes/auth.routes.js';
import { CookiesRoutes } from '@routes/cookies.routes.js';
import { dataLayerRoutes } from '@routes/dataLayer.routes.js';
import { healthCheckRoutes } from '@routes/health-check.routes.js';
import { municipalitiesRoutes } from '@routes/municipality.routes.js';
import { CookiesPolicyRoutes } from '@routes/cookies-policy.routes.js';
import { datasourceRoutes } from '@routes/datasource.routes.js';
import { assetsRoutes } from '@routes/asset.routes.js';
import config from './config/index.js';
import { registerPlugins } from './plugins/index.js';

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
  await server.register(assetsRoutes, { prefix: '/api' });
  await server.register(dataLayerRoutes, { prefix: '/api' });

  if (!process.argv[3]) {
    config();
  }

  // Fastify API Documentation File Generation
  server.ready((err) => {
    if (err) throw err;

    const swaggerData = server.swagger();

    fs.writeFileSync('./api_documentation.yml', yaml.dump(swaggerData));
  });

  try {
    await server.listen({
      port: parseInt(process.env.PORT as string, 10),
      host: '0.0.0.0',
    });
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
})();

export default server;
