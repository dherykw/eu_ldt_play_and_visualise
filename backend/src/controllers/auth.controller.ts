import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';

// export async function getUser(
//   request: FastifyRequest,
//   reply: FastifyReply,
//   server: FastifyInstance
// ) {
//   const user = await getUserFromToken(server, request.cookies.access_token);

//   if (!user) {
//     return reply
//       .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
//       .send({ error: 'Unauthorized' });
//   }

//   return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(user);
// }

export async function getUser(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  // Obtener el access_token de las cookies
  const accessToken = request.cookies.access_token;

  if (!accessToken) {
    return reply
      .code(401)
      .send({ error: 'Access token is missing or expired' });
  }

  const userInfoEndpoint =
    'http://localhost:9080/realms/LDT/protocol/openid-connect/userinfo';

  try {
    // Hacer una petición al endpoint de userinfo de Keycloak
    const response = await fetch(userInfoEndpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`, // Usar el access_token para autenticarse
      },
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Failed to fetch user info:', error);
      return reply
        .code(response.status)
        .send({ error: 'Failed to fetch user info', detail: error });
    }

    // Obtener la información del usuario en formato JSON
    const userInfo = await response.json();
    console.log('User Info:', userInfo);

    // Retornar la información del usuario al frontend
    return reply.send(userInfo);
  } catch (err: any) {
    console.error('Unexpected error:', err);
    return reply
      .code(500)
      .send({ error: 'Unexpected error', detail: err.message });
  }
}

// export async function getLoginUrl(
//   request: FastifyRequest,
//   reply: FastifyReply,
//   server: FastifyInstance
// ) {
//   try {
//     return reply
//       .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
//       .send(await getLoginUrlFromProvider(request, reply, server));
//   } catch (error) {
//     request.log.error(error);

//     return reply
//       .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
//       .send({ error: 'Authentication failed' });
//   }
// }

export async function getLoginUrl(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  const keycloakBaseUrl = 'http://localhost:9080';
  const realm = 'LDT';
  const clientId = 'admin-client';
  const redirectUri = 'http://localhost:3000/api/auth/callback';
  const responseType = 'code';
  const scope = 'openid';
  const state = 'abc123'; // puedes generar esto dinámicamente
  const nonce = 'xyz789'; // también deberías generarlo

  const loginUrl =
    `${keycloakBaseUrl}/realms/${realm}/protocol/openid-connect/auth` +
    `?client_id=${encodeURIComponent(clientId)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&response_type=${responseType}` +
    `&scope=${scope}` +
    `&state=${state}` +
    `&nonce=${nonce}`;
  console.log('Login URL:', loginUrl);
  // return reply.send({ loginUrl });

  // return reply.redirect(loginUrl);
  return reply.code(200).send({ loginUrl });
}

// export async function callback(request: FastifyRequest, reply: FastifyReply) {
//   const { code } = request.query as { code: string };

//   if (!code) {
//     return reply.code(400).send({ error: 'Missing authorization code' });
//   }

//   const tokenEndpoint =
//     'http://localhost:9080/realms/LDT/protocol/openid-connect/token';
//   const clientId = 'admin-client';
//   const clientSecret = 'admin-secret'; // <-- reemplaza con el real
//   const redirectUri = 'http://localhost:3000/api/auth/callback';

//   const body = new URLSearchParams({
//     grant_type: 'authorization_code',
//     code,
//     client_id: clientId,
//     client_secret: clientSecret,
//     redirect_uri: redirectUri,
//   });

//   try {
//     const response = await fetch(tokenEndpoint, {
//       method: 'POST',
//       headers: {
//         'Content-Type': 'application/x-www-form-urlencoded',
//       },
//       body,
//     });

//     if (!response.ok) {
//       const error = await response.text();
//       console.error('Token exchange failed:', error);
//       return reply
//         .code(response.status)
//         .send({ error: 'Token exchange failed', detail: error });
//     }

//     const tokens = await response.json();
//     console.log('Tokens received:', tokens);

//     // Aquí podrías guardar los tokens en cookies o iniciar sesión
//     return reply.send(tokens);
//   } catch (err: any) {
//     console.error('Unexpected error:', err);
//     return reply
//       .code(500)
//       .send({ error: 'Unexpected error', detail: err.message });
//   }
// }

// export async function callback(
//   request: FastifyRequest,
//   reply: FastifyReply,
//   server: FastifyInstance
// ) {
//   const { code } = request.query as { code: string };

//   console.log('Callback code:', code);

//   // if (!code) {
//   //   return reply
//   //     .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
//   //     .send({ error: 'No code provided' });
//   // }

//   // try {
//   //   const tokenResponse = await getTokenFromCodeFlow(request, server);

//   //   reply.setCookie('access_token', tokenResponse.token.access_token, {
//   //     path: '/',
//   //     httpOnly: true,
//   //     secure: true,
//   //     sameSite: 'lax',
//   //   });

//   //   if (tokenResponse.token.id_token) {
//   //     reply.setCookie('id_token', tokenResponse.token.id_token, {
//   //       path: '/',
//   //       httpOnly: true,
//   //       secure: true,
//   //       sameSite: 'lax',
//   //     });
//   //   }

//   //   reply.clearCookie('oauth2-code-verifier', { path: '/' });
//   //   reply.clearCookie('oauth2-redirect-state', { path: '/' });

//   //   if (tokenResponse.token.refresh_token) {
//   //     reply.setCookie('refresh_token', tokenResponse.token.refresh_token, {
//   //       path: '/',
//   //       httpOnly: true,
//   //       secure: true,
//   //       sameSite: 'lax',
//   //     });
//   //   }

//   //   return reply.redirect(process.env.FRONTEND_URL ?? '');
//   // } catch (error) {
//   //   request.log.error(error);

//   //   return reply
//   //     .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
//   //     .send({ error: 'Authentication failed' });
//   // }
// }

export async function callback(request: FastifyRequest, reply: FastifyReply) {
  const { code } = request.query as { code: string };

  if (!code) {
    return reply.code(400).send({ error: 'Missing authorization code' });
  }

  const tokenEndpoint =
    'http://localhost:9080/realms/LDT/protocol/openid-connect/token';
  const clientId = 'admin-client';
  const clientSecret = 'admin-secret'; // <-- reemplaza con el real
  const redirectUri = 'http://localhost:3000/api/auth/callback';

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
  });

  try {
    const response = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Token exchange failed:', error);
      return reply
        .code(response.status)
        .send({ error: 'Token exchange failed', detail: error });
    }

    const tokens = await response.json();
    console.log('Tokens received:', tokens);

    // Guardar id_token, access_token y refresh_token en cookies seguras
    if (tokens.id_token) {
      reply.setCookie('id_token', tokens.id_token, {
        path: '/',
        httpOnly: true,
        secure: true, // ⚠️ Usa true en producción con HTTPS
        sameSite: 'lax',
        // maxAge: 60 * 60, // 1 hora
      });
    }

    if (tokens.access_token) {
      reply.setCookie('access_token', tokens.access_token, {
        path: '/',
        httpOnly: true,
        secure: true, // ⚠️ Usa true en producción con HTTPS
        sameSite: 'lax',
        // maxAge: 60 * 60, // 1 hora
      });
    }

    if (tokens.refresh_token) {
      reply.setCookie('refresh_token', tokens.refresh_token, {
        path: '/',
        httpOnly: true,
        secure: true, // ⚠️ Usa true en producción con HTTPS
        sameSite: 'lax',
        // maxAge: 60 * 60 * 24 * 30, // 30 días
      });
    }

    // Redirigir al frontend
    return reply.redirect('http://localhost:5173/');
  } catch (err: any) {
    console.error('Unexpected error:', err);
    return reply
      .code(500)
      .send({ error: 'Unexpected error', detail: err.message });
  }
}

export async function refreshToken(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    const refreshTokenCookie = request.cookies.refresh_token;
    if (!refreshTokenCookie) {
      return reply.status(401).send({ error: 'No refresh token found' });
    }

    const tokenEndpoint = process.env.OAUTH2_TOKEN_URL!;
    const clientId = process.env.OAUTH2_CLIENT_ID;
    const clientSecret = process.env.OAUTH2_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return reply
        .status(500)
        .send({ error: 'OAuth2 client ID or secret is missing' });
    }

    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshTokenCookie,
      client_id: clientId,
      client_secret: clientSecret,
    });

    const response = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    if (!response.ok) {
      throw new Error('Failed to refresh token');
    }

    const tokenResponse = await response.json();

    reply.setCookie('access_token', tokenResponse.access_token, {
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
    });

    if (tokenResponse.refresh_token) {
      reply.setCookie('refresh_token', tokenResponse.refresh_token, {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
    }

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send({ message: 'Token refreshed' });
  } catch (error) {
    request.log.error(error);
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'Failed to refresh token' });
  }
}

export async function logout(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  const idToken = request.cookies.id_token;

  const keycloakIssuer = process.env.OAUTH2_OAUTH_ISSUER!;
  const clientId = process.env.OAUTH2_CLIENT_ID!;
  const clientSecret = process.env.OAUTH2_CLIENT_SECRET!;

  if (idToken) {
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

      if (!response.ok) {
        request.log.warn(
          `Failure to revoke token: ${response.status} ${response.statusText}`
        );

        return reply
          .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
          .send({
            error: 'Error revoking session, please try again later.',
          });
      }
    } catch (err) {
      request.log.error('Error logging out', err);

      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
        .send({
          error: 'Error logging out, please try again later.',
        });
    }
  }

  reply.clearCookie('access_token', {
    path: '/',
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
  });

  reply.clearCookie('refresh_token', {
    path: '/',
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
  });

  reply.clearCookie('id_token', {
    path: '/',
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
  });

  const loginUrl = await server.oauth2.generateAuthorizationUri(request, reply);
  return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(loginUrl);
}
