import { assetsRoutes } from '@routes/asset.routes.js';
import { authRoutes } from '@routes/auth.routes.js';
import { CookiesPolicyRoutes } from '@routes/cookies-policy.routes.js';
import { CookiesRoutes } from '@routes/cookies.routes.js';
import { datasourceRoutes } from '@routes/datasource.routes.js';
import { healthCheckRoutes } from '@routes/health-check.routes.js';
import { municipalitiesRoutes } from '@routes/municipality.routes.js';
import ajvErrors from 'ajv-errors';
import fastify from 'fastify';
import fs from 'fs';
import yaml from 'js-yaml';
import config from './config/index.js';
import { registerPlugins } from './plugins/index.js';
import { AggregateError } from './types/log-err.types.js';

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
  try {
    await registerPlugins(server);

    await server.register(authRoutes, { prefix: '/api' });
    await server.register(healthCheckRoutes, { prefix: '/api' });
    await server.register(municipalitiesRoutes, { prefix: '/api' });
    await server.register(CookiesPolicyRoutes, { prefix: '/api' });
    await server.register(CookiesRoutes, { prefix: '/api' });
    await server.register(datasourceRoutes, { prefix: '/api' });
    await server.register(assetsRoutes, { prefix: '/api' });

    if (!process.argv[3]) {
      await config();
    }

    server.ready((err) => {
      if (err) throw err;

      const swaggerData = server.swagger();
      fs.writeFileSync('./api_documentation.yml', yaml.dump(swaggerData));
    });

    await server.listen({
      port: parseInt(process.env.PORT as string, 10),
      host: '0.0.0.0',
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    const isDbConnectionError =
      (err instanceof Error &&
        (err as AggregateError).code === 'ECONNREFUSED') ||
      errorMsg.includes('connect ECONNREFUSED');

    const errorDetails = {
      message: isDbConnectionError
        ? 'Unable to connect to the database'
        : 'Failed to start the application',
      error: {
        message: errorMsg,
        stack: err instanceof Error ? err.stack : undefined,
        code: err instanceof Error ? (err as AggregateError).code : undefined,
        aggregateErrors:
          err instanceof Error && (err as AggregateError).errors
            ? (err as AggregateError).errors?.map((e) => ({
                message: e.message,
                code: e.code,
                address: e.address,
                port: e.port,
              }))
            : undefined,
      },
    };

    server.log.error(errorDetails);
    process.exit(1);
  }
})();

export default server;
