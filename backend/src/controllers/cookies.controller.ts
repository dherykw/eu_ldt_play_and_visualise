import { CookiesService } from '@services/cookies.service';
import { FastifyReply, FastifyRequest } from 'fastify';

export class CookiesController {
  static async getCookies(request: FastifyRequest, reply: FastifyReply) {
    try {
      const cookies = await CookiesService.getCookies(request);
      return reply.status(200).send({
        message: 'Cookies retrieved successfully',
        data: cookies,
      });
    } catch (err) {
      return reply.status(400).send({ message: 'Unexpected Error', err });
    }
  }
}
