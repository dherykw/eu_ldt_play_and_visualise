import fastify from 'fastify';
import { registerPlugins } from './plugins/index.ts';
import { routes as dummyRoutes } from './routes/dummy.ts';
import config from './config/index';

const server = fastify({ logger: true });

(async () => {
  // Registrar plugins
  await registerPlugins(server);

  // Registrar rutas después de cargar plugins
  await server.register(dummyRoutes, { prefix: '/api' });

  // Configurar la aplicación
  config(server);

  try {
    await server.listen({ port: 3000 });
    console.log('Servidor listo en http://localhost:3000');
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
})();

export default server;
