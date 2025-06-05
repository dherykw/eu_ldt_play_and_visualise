import { FastifyReply, FastifyRequest } from 'fastify';
import { CookiesPolicyService } from '../services/cookies-policy.service.js';
import { CreateUserCookiesPolicyBody } from '../types/cookies-policy.types.js';

export class CookiesPolicyController {
  static async createUserCookiesPolicy(
    request: FastifyRequest<{ Body: CreateUserCookiesPolicyBody[] }>,
    reply: FastifyReply
  ) {
    console.log('=== START: createUserCookiesPolicy ===');
    console.log('Request headers:', JSON.stringify(request.headers, null, 2));
    console.log('Request body type:', typeof request.body);
    console.log('Request body raw:', request.body);
    
    const rawUserCookiesPolicy = request.body;
    console.log('Raw user cookies policy:', JSON.stringify(rawUserCookiesPolicy, null, 2));

    // Optional: Log raw input to see what's coming from the request
    // if (rawUserCookiesPolicy && rawUserCookiesPolicy.length > 0) {
    //   console.log("Raw User ID: %s", rawUserCookiesPolicy[0].user_id);
    //   console.log("Raw Cookie ID: %s", rawUserCookiesPolicy[0].cookie_id);
    //   console.log("Raw Acceptance DT (string): %s", rawUserCookiesPolicy[0].acceptance_datetime);
    // }

    try {
      // Transform the data: convert acceptance_datetime string to Date object
      const transformedUserCookiesPolicy = rawUserCookiesPolicy.map(policy => ({
        ...policy,
        // Ensure acceptance_datetime is treated as a string before converting to Date
        // The 'as unknown as string' helps bypass TypeScript's assumption that it's already a Date
        acceptance_datetime: new Date(policy.acceptance_datetime as unknown as string),
      }));

      // Optional: Log transformed data
      // if (transformedUserCookiesPolicy && transformedUserCookiesPolicy.length > 0) {
      //   console.log("Transformed Acceptance DT (Date object): %s", transformedUserCookiesPolicy[0].acceptance_datetime);
      // }

      const result =
        await CookiesPolicyService.createUserCookiesPolicy(transformedUserCookiesPolicy);

      return reply.status(200).send({
        message: 'Cookie policy created successfully',
        data: result,
      });
    } catch (error) {
      console.error('Error in createUserCookiesPolicy controller:', error);
      return reply.status(400).send({ message: 'Unexpected Error creating cookie policy' });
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
    } catch {
      return reply.status(400).send({ message: 'Unexpected Error' });
    }
  }
}
