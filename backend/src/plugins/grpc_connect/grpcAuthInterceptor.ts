import { Code, ConnectError, Interceptor } from '@connectrpc/connect';
import { authProvider } from '../../providers/provider-resolver.js';

export const grpcAuthInterceptor: Interceptor = (next) => async (req) => {
  const authorizationHeader = req.header.get('authorization'); // @wip: Use the cookie header
  const token = authorizationHeader?.split(' ')[1];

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
