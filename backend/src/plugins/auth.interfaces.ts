import { FastifyReply } from 'fastify';

interface IAuthReply extends FastifyReply {
  code: (statusCode: number) => IAuthReply;
}

export { IAuthReply };
