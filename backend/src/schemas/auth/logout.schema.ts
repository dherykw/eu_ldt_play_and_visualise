import { FastifySchema } from 'fastify';

export const AuthLogoutSchema: FastifySchema = {
  tags: ['Auth'],
  summary: 'Logout user and return new login URL',
  description: `
    Ends the user session by clearing authentication cookies and revoking the session with the OAuth2 provider.
    Returns a new login URL to restart the OAuth2 flow.
  `,
  response: {
    200: {
      type: 'string',
      description: 'Login URL for re-authentication after logout.',
      examples: ['https://auth.example.com/oauth2/authorize?...'],
    },
    500: {
      type: 'object',
      description: 'Error during logout or token revocation.',
      properties: {
        message: { type: 'string' },
      },
      required: ['message'],
      examples: [
        { error: 'Error logging out, please try again later.' },
        { error: 'Error revoking session, please try again later.' },
      ],
    },
  },
};
