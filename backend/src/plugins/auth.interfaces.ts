import { FastifyRequest, FastifyReply } from 'fastify';

interface IAuthRequest extends FastifyRequest {
  jwtVerify: () => Promise<void>;
}

interface IAuthReply extends FastifyReply {
  code: (statusCode: number) => IAuthReply;
}

export { IAuthRequest, IAuthReply };
