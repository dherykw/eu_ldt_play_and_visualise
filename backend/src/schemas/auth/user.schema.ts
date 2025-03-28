import { FastifySchema } from 'fastify';

export const AuthUserSchema: FastifySchema = {
  response: {
    200: {
      type: 'object',
      properties: {
        sub: { type: 'string' },
        email_verified: { type: 'boolean' },
        name: { type: 'string' },
        preferred_username: { type: 'string' },
        given_name: { type: 'string' },
        family_name: { type: 'string' },
        email: { type: 'string' },
      },
      required: [
        'sub',
        'email_verified',
        'name',
        'preferred_username',
        'given_name',
        'family_name',
        'email',
      ],
    },
    401: {
      type: 'object',
      properties: {
        error: { type: 'string' },
      },
      required: ['error'],
    },
  },
};
