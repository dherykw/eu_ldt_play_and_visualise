import { FastifyInstance } from 'fastify';

export async function routes(server: FastifyInstance) {
  server.get('/dummy', async () => {
    return { message: 'Hello World!' };
  });
}
