import fastify from 'fastify';
import { registerPlugins } from './plugins/index.ts';
import { routes as dummyRoutes } from './routes/dummy.ts';
import config from './config/index';
import fs from 'fs';
import yaml from 'js-yaml';

const server = fastify({ logger: true });

(async () => {
  // Registrar plugins
  await registerPlugins(server);

  // Registrar rutas después de cargar plugins
  await server.register(dummyRoutes, { prefix: '/api' });

  // Configurar la aplicación
  config(server);

  // Fastify
  server.ready((err) => {
    if (err) throw err;
    // Obtiene el esquema OpenAPI generado
    const swaggerData = server.swagger();   
    // Guarda el esquema en un archivo YAML  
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
