import Cookie from '@models/cookie.model';
import { CookiesService } from '@services/cookies.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';

export class CookiesController {
  static async getCookies(request: FastifyRequest, reply: FastifyReply) {
    try {
      const cookies: Cookie[] = await CookiesService.getCookies();
      return reply.status(200).send({
        message: 'Cookies retrieved successfully',
        data: cookies,
      });
    } catch (err) {
      return reply.status(400).send({ message: 'Unexpected Error', err });
    }
  }
}
