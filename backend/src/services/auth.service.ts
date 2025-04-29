import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { User } from '../types/user.model';

export async function getUserFromToken(
  server: FastifyInstance,
  token?: string | null
): Promise<User | null> {
  if (!token) return null;

  try {
    return (await server.oauth2.userinfo(token)) as User;
  } catch {
    return null;
  }
}

export async function getLoginUrlFromProvider(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
): Promise<string> {
  console.log('HOOOLAAAAAAAAAAAAAAAAAAA');
  console.log('getLoginUrlFromProvider', request.url);
  return server.oauth2.generateAuthorizationUri(request, reply);
}

export async function getTokenFromCodeFlow(
  request: FastifyRequest,
  server: FastifyInstance
) {
  return server.oauth2.getAccessTokenFromAuthorizationCodeFlow(request);
}

export async function logoutFromProvider(idToken: string): Promise<boolean> {
  const keycloakIssuer = process.env.OAUTH2_OAUTH_ISSUER!;
  const clientId = process.env.OAUTH2_CLIENT_ID!;
  const clientSecret = process.env.OAUTH2_CLIENT_SECRET!;

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    id_token_hint: idToken,
  });

  try {
    const response = await fetch(
      `${keycloakIssuer}/protocol/openid-connect/logout`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
      }
    );

    return response.ok;
  } catch {
    return false;
  }
}
