import { FastifyReply, FastifyRequest } from 'fastify';
import { CookiesPolicyService } from '../services/cookies-policy.service';
import { CreateUserCookiesPolicyBody } from '../types/cookies-policy.types';

export class CookiesPolicyController {
  static async createUserCookiesPolicy(
    request: FastifyRequest<{ Body: CreateUserCookiesPolicyBody }>,
    reply: FastifyReply
  ) {
    const userCookiesPolicy = request.body;

    try {
      const result =
        await CookiesPolicyService.createUserCookiesPolicy(userCookiesPolicy);

      return reply.status(200).send({
        message: 'Cookie policy created successfully',
        data: result,
      });
    } catch (err) {
      console.error(err);
      return reply.status(400).send({ message: 'Unexpected Error' });
    }
  }
}
