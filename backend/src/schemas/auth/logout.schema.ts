import { FastifySchema } from 'fastify';

export const AuthLogoutSchema: FastifySchema = {
  tags: ['Auth'],
  summary: 'Logout user',
  description: `
    Ends the user session by clearing authentication cookies (access_token, refresh_token, id_token)
    and revoking the session with the OAuth2 provider.
  `,
  response: {
    200: {
      type: 'object',
      description: `
        Indicates successful logout: clears HTTP-only cookies for access_token, refresh_token, 
        and id_token, and returns a success message.
      `,
      properties: {
        message: {
          type: 'string',
          description: 'Confirmation of successful logout',
        },
      },
      required: ['message'],
      examples: [{ message: 'Logged out successfully' }],
      headers: {
        'set-cookie': {
          type: 'string',
          description:
            'Clears cookies for access_token, refresh_token, and id_token',
          examples: [
            'access_token=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
            'refresh_token=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
            'id_token=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
          ],
        },
      },
    },
    400: {
      type: 'object',
      description: 'Missing ID token cookie.',
      properties: {
        error: { type: 'string' },
      },
      required: ['error'],
      examples: [{ error: 'ID token is missing, cannot log out' }],
    },
    500: {
      type: 'object',
      description: 'Error during logout or token revocation.',
      properties: {
        error: { type: 'string' },
        detail: { type: 'string' },
      },
      required: ['error', 'detail'],
      examples: [
        {
          error: 'Failed to log out',
          detail: 'Invalid ID token',
        },
      ],
    },
  },
};
