import { FastifyReply, FastifyRequest } from 'fastify';
import { CookiesPolicyService } from '../services/cookies-policy.service.ts';
import { CreateUserCookiesPolicyBody } from '../types/cookies-policy.types.ts';

export class CookiesPolicyController {
  static async createUserCookiesPolicy(
    request: FastifyRequest<{ Body: CreateUserCookiesPolicyBody }>,
    reply: FastifyReply
  ) {
    const userCookiesPolicy = request.body;
    console.log('userCookiesPolicy', userCookiesPolicy);

    try {
      const result =
        await CookiesPolicyService.createUserCookiesPolicy(userCookiesPolicy);

      return reply.status(200).send({
        message: 'Cookie policy created successfully',
        data: result,
      });
    } catch (err) {
      return reply.status(400).send({ message: 'Unexpected Error' });
    }
  }

  static async getUserCookiesPolicy(
    request: FastifyRequest<{ Params: { userId: string } }>,
    reply: FastifyReply
  ) {
    const { userId } = request.params;

    try {
      const result = await CookiesPolicyService.getUserCookiesPolicy(userId);

      if (!result) {
        return reply.status(404).send({ message: 'User not found' });
      }

      return reply.status(200).send({
        message: 'Cookie policy retrieved successfully',
        data: result,
      });
    } catch (err) {
      return reply.status(400).send({ message: 'Unexpected Error' });
    }
  }
}
