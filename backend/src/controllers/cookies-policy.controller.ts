import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { authProvider } from '../providers/provider-resolver.js';
import {
  createUserCookiesPolicyService,
  findCookiePolicyByUserIdService,
} from '../services/cookies-policy.service.js';
import { CreateUserCookiesPolicyBody } from '../types/cookies-policy.types.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

export const createUserCookiesPolicy = async (
  req: FastifyRequest<{ Body: CreateUserCookiesPolicyBody[] }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { body } = req;

    if (!body) {
      res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Body is required' });
      return;
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!userInfo.sub) {
      res
        .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
        .send({ error: 'User ID is required' });
      return;
    }

    const result = await createUserCookiesPolicyService(body, userInfo.sub);

    res.status(HTTP_CONSTANTS.HTTP_STATUS_CREATED).send({
      data: result,
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('Cookie policy already accepted')) {
      res
        .status(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT)
        .send({ error: 'Cookie policy already accepted for this user' });
    }

    res.status(400).send({
      error: 'Bad Request',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const findCookiePolicyByUserId = async (
  request: FastifyRequest<{ Params: { userId: string } }>,
  reply: FastifyReply
): Promise<void> => {
  const { userId } = request.params;

  if (!userId) {
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
      .send({ error: 'UserId is required' });
  }

  try {
    const { userInfo } = await authProvider.getUserInfo(
      request.cookies.access_token
    );

    if (userInfo.sub !== userId) {
      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
        .send({ error: 'Unauthorized access to user cookies policy' });
    }

    const result = await findCookiePolicyByUserIdService(userId);

    const sanitizedResult = sanitizeResponse(result);

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizedResult ? [sanitizedResult] : []);
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('User ID is required')) {
      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'User ID is required' });
    }

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error finding user cookies policy',
      details: errorMessage,
    });
  }
};

// export class CookiesPolicyController {
//   // static async createUserCookiesPolicy(
//   //   request: FastifyRequest<{ Body: CreateUserCookiesPolicyBody[] }>,
//   //   reply: FastifyReply
//   // ) {
//   //   const userCookiesPolicy = request.body;

//   //   try {
//   //     const result =
//   //       await CookiesPolicyService.createUserCookiesPolicy(userCookiesPolicy);

//   //     return reply.status(200).send({
//   //       message: 'Cookie policy created successfully',
//   //       data: result,
//   //     });
//   //   } catch (error) {
//   //     return reply.status(400).send({
//   //       error: 'Bad Request',
//   //       details: error instanceof Error ? error.message : 'Unknown error',
//   //     });
//   //   }
//   // }

//   static async getUserCookiesPolicy(
//     request: FastifyRequest<{ Params: { userId: string } }>,
//     reply: FastifyReply
//   ) {
//     const { userId } = request.params;

//     try {
//       const result = await CookiesPolicyService.getUserCookiesPolicy(userId);

//       if (!result) {
//         return reply.status(404).send({ message: 'User not found' });
//       }

//       return reply.status(200).send({
//         message: 'Cookie policy retrieved successfully',
//         data: result,
//       });
//     } catch {
//       return reply.status(400).send({ message: 'Unexpected Error' });
//     }
//   }
// }
