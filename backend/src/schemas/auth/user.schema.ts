import { FastifySchema } from 'fastify';

export const AuthUserSchema: FastifySchema = {
  tags: ['Auth'],
  summary: 'Get user information',
  description: `
    Returns the user information associated with the access token stored in the cookie.
    If the cookie with the access token does not exist or is invalid, responds with 401.
  `,
  response: {
    200: {
      type: 'object',
      description: 'Authenticated user information',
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
      examples: [
        {
          sub: '1234567890',
          email_verified: true,
          name: 'Juan Pérez',
          preferred_username: 'juanp',
          given_name: 'Juan',
          family_name: 'Pérez',
          email: 'juan@example.com',
        },
      ],
    },
    401: {
      type: 'object',
      description: 'Authentication error. The token is nonexistent or invalid.',
      properties: {
        error: { type: 'string' },
      },
      required: ['error'],
      examples: [
        { error: 'Unauthorized' },
      ],
    },
  },
};
