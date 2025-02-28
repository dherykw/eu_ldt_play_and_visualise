import fp from 'fastify-plugin';
import fastifyJwt from '@fastify/jwt';
import { FastifyInstance } from 'fastify';
import { FastifyRequest, FastifyReply } from 'fastify';

export default fp(async (fastify: FastifyInstance) => {
  fastify.register(fastifyJwt, {
    secret: process.env.JWT_SECRET || 'supersecretkey', // Usa variables de entorno en producción
  });

interface AuthRequest extends FastifyRequest {
    jwtVerify: () => Promise<void>;
}

interface AuthReply extends FastifyReply {
    code: (statusCode: number) => AuthReply;
}

fastify.decorate("authenticate", async (request: AuthRequest, reply: AuthReply) => {
    try {
        await request.jwtVerify();
    } catch (err) {
        reply.code(401).send({ error: 'Unauthorized' });
    }
});
});
