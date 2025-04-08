import { FastifySchema } from 'fastify';

export const AuthCallbackSchema: FastifySchema = {
  tags: ['Auth'],
  summary: 'OAuth2 Callback',
  description: `
    Handles the OAuth2 callback, receiving the 'code' from the provider.
    With this code, it requests the access token and sets it as a cookie.
  `,
  querystring: {
    type: 'object',
    properties: {
      code: {
        type: 'string',
        description: 'Authorization code returned by the OAuth2 provider',
      },
    },
    required: ['code'],
  },
  response: {
    200: {
      type: 'object',
      description: 'Indicates successful authentication: sets a cookie and redirects to the frontend.',
      properties: {
        message: { type: 'string' },
      },
      examples: [
        { message: 'Authentication successful' },
      ],
    },
    400: {
      type: 'object',
      description: 'Missing or invalid "code" parameter.',
      properties: {
        error: { type: 'string' },
      },
      required: ['error'],
      examples: [
        { error: 'No code provided' },
      ],
    },
    500: {
      type: 'object',
      description: 'Failed to obtain token or internal error.',
      properties: {
        error: { type: 'string' },
      },
      required: ['error'],
      examples: [
        { error: 'Authentication failed' },
      ],
    },
  },
};
