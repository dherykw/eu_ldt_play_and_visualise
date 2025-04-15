import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { User } from '../types/user.model';

export async function getUser(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  try {
    const token = request.cookies.access_token;
    if (!token) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }

    const user = (await server.oauth2.userinfo(token)) as User;
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(user);
  } catch (error) {
    request.log.error(error);
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'Unauthorized' });
  }
}

export async function getLoginUrl(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  try {
    const loginUrl = await server.oauth2.generateAuthorizationUri(
      request,
      reply
    );
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(loginUrl);
  } catch (error) {
    request.log.error(error);
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
      .send({ error: 'Authentication failed' });
  }
}

export async function callback(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  const { code } = request.query as { code: string };
  if (!code) return reply.status(400).send({ error: 'No code provided' });

  try {
    const tokenResponse =
      await server.oauth2.getAccessTokenFromAuthorizationCodeFlow(request);
    reply.setCookie('access_token', tokenResponse.token.access_token, {
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
    });

    // refresh token
    if (tokenResponse.token.refresh_token) {
      reply.setCookie('refresh_token', tokenResponse.token.refresh_token, {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
    }

    return reply.redirect(process.env.FRONTEND_URL ?? '');
  } catch (error) {
    request.log.error(error);
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
      .send({ error: 'Authentication failed' });
  }
}

// export async function refreshToken(
//   request: FastifyRequest,
//   reply: FastifyReply,
//   server: FastifyInstance
// ) {
//   try {
//     const refreshToken = request.cookies.refresh_token;

//     if (!refreshToken) {
//       return reply.status(401).send({ error: 'No hay token de refresco disponible' });
//     }

//     // Obtener un nuevo token usando el refresh_token
//     const tokenSet = await server.oauth2.refreshAccessToken(refreshToken);

//     // Actualizar cookies con los nuevos tokens
//     reply.setCookie('access_token', tokenSet.access_token, {
//       path: '/',
//       httpOnly: true,
//       secure: true,
//       sameSite: 'lax',
//     });

//     if (tokenSet.refresh_token) {
//       reply.setCookie('refresh_token', tokenSet.refresh_token, {
//         path: '/',
//         httpOnly: true,
//         secure: true,
//         sameSite: 'lax',
//       });
//     }

//     return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
//       message: 'Token refrescado exitosamente'
//     });
//   } catch (error) {
//     request.log.error(error);
//     // Si hay un error, limpiar las cookies para forzar un nuevo login
//     reply.clearCookie('access_token');
//     reply.clearCookie('refresh_token');

//     return reply
//       .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
//       .send({ error: 'Error al refrescar el token' });
//   }
// }
export async function refreshToken(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  try {
    // Paso 1: Obtener el refresh_token desde las cookies
    const refreshToken = request.cookies.refresh_token;
    if (!refreshToken) {
      return reply.status(401).send({ error: 'No refresh token found' });
    }

    // Paso 2: Obtener las variables de entorno
    const tokenEndpoint = process.env.OAUTH2_TOKEN_URL!;
    const clientId = process.env.OAUTH2_CLIENT_ID;
    const clientSecret = process.env.OAUTH2_CLIENT_SECRET;

    // Paso 3: Validar que clientId y clientSecret están definidos
    if (!clientId || !clientSecret) {
      return reply
        .status(500)
        .send({ error: 'OAuth2 client ID or secret is missing' });
    }

    // Paso 4: Crear el body para la solicitud
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
    });

    // Paso 5: Hacer la solicitud al servidor OAuth2 usando fetch
    const response = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    // Verificamos si la solicitud fue exitosa
    if (!response.ok) {
      const errorDetails = await response.json();
      console.log('Error Details:', errorDetails);
      throw new Error('Failed to refresh token');
    }

    // Paso 6: Obtener los datos de la respuesta (los nuevos tokens)
    const tokenResponse = await response.json();
    console.log('Token Refreshed:', tokenResponse);

    // Paso 7: Guardar el nuevo access_token en las cookies
    reply.setCookie('access_token', tokenResponse.access_token, {
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
    });

    // Paso 8: Si el servidor te da un nuevo refresh_token, también lo guardas
    if (tokenResponse.refresh_token) {
      reply.setCookie('refresh_token', tokenResponse.refresh_token, {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
    }

    // Paso 9: Responder con un mensaje de éxito
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send({ message: 'Token refreshed' });
  } catch (error) {
    // Si algo falla, mostramos un error
    request.log.error(error);
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'Failed to refresh token' });
  }
}
