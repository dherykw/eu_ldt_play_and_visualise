import { FastifySchema } from 'fastify';

export const AuthLoginUrlSchema: FastifySchema = {
  tags: ['Auth'],
  summary: 'Get OAuth2 Login URL',
  description: `
    Generates the login URL (OAuth2).
    This URL allows redirecting the user to the OAuth2 provider to
    complete the authentication flow.
  `,
  // Define a schema for 'querystring' here if necessary:
  querystring: {
    type: 'object',
    properties: {
      redirectUri: {
        type: 'string',
        description: 'Return URL after completing authentication.',
      },
    },
    required: [],
  },
  response: {
    200: {
      type: 'string',
      description: 'Returns the authentication URL as plain text.',
      examples: ['https://oauth2.provider.com/authorize?response_type=...'],
    },
    500: {
      type: 'object',
      description:
        'Error generating the login URL or processing authentication.',
      properties: {
        error: { type: 'string' },
      },
      required: ['error'],
      examples: [
        {
          error: 'Authentication failed',
        },
      ],
    },
  },
};
