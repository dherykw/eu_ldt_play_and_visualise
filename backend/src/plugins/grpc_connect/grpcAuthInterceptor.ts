import { Code, ConnectError, Interceptor } from '@connectrpc/connect';
import { authProvider } from '../../providers/provider-resolver.js';

export const grpcAuthInterceptor: Interceptor = (next) => async (req) => {
  const cookieHeader = req.header.get('cookie');
  let token: string | undefined;

  if (cookieHeader) {
    const cookies = cookieHeader.split(';');
    const accessTokenCookie = cookies.find((cookie) =>
      cookie.trim().startsWith('access_token=')
    );
    if (accessTokenCookie) {
      token = accessTokenCookie.trim().substring('access_token='.length);
    }
  }

  if (!token) {
    throw new ConnectError(
      'Missing authentication token',
      Code.Unauthenticated
    );
  }

  try {
    const { roles } = await authProvider.getUserInfo(token);

    if (!roles || roles.length === 0) {
      throw new ConnectError(
        'Forbidden: insufficient permissions (no roles assigned)',
        Code.PermissionDenied
      );
    }

    return next(req);
  } catch (err: any) {
    if (err instanceof ConnectError) {
      throw err;
    }
    throw new ConnectError(
      `Unauthorized: ${err.message || 'Invalid token'}`,
      Code.Unauthenticated
    );
  }
};
