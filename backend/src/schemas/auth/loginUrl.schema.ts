import { FastifySchema } from 'fastify';

export const AuthLoginUrlSchema: FastifySchema = {
  response: {
    200: {
      type: 'string',
    },
    500: {
      type: 'object',
      properties: {
        error: { type: 'string' },
      },
      required: ['error'],
    },
  },
};
