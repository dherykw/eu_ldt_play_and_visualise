import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ConnectError, Code } from '@connectrpc/connect';
import { grpcAuthInterceptor } from '../../../src/plugins/grpc_connect/grpcAuthInterceptor.js';
import { authProvider } from '../../../src/providers/provider-resolver.js';

describe('grpcAuthInterceptor', () => {
  let mockNext: any;
  let mockReq: any;

  beforeEach(() => {
    mockNext = vi.fn();
    mockReq = {
      header: new Headers(),
    };
    vi.clearAllMocks();
  });

  it('should throw ConnectError with Code.Unauthenticated if token is missing', async () => {
    await expect(grpcAuthInterceptor(mockNext)(mockReq)).rejects.toThrow(
      new ConnectError('Missing authentication token', Code.Unauthenticated)
    );
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should throw ConnectError with Code.Unauthenticated if authProvider.getUserInfo throws an error', async () => {
    mockReq.header.set('cookie', 'access_token=some-token');
    vi.spyOn(authProvider, 'getUserInfo').mockRejectedValueOnce(
      new Error('Invalid token')
    );

    await expect(grpcAuthInterceptor(mockNext)(mockReq)).rejects.toThrow(
      new ConnectError('Unauthorized: Invalid token', Code.Unauthenticated) // This message is still correct if authProvider.getUserInfo throws 'Invalid token'
    );
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should throw ConnectError with Code.PermissionDenied if user has no roles', async () => {
    mockReq.header.set('cookie', 'access_token=valid-token');
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValueOnce({ roles: [] });

    await expect(grpcAuthInterceptor(mockNext)(mockReq)).rejects.toThrow(
      new ConnectError(
        'Forbidden: insufficient permissions (no roles assigned)',
        Code.PermissionDenied
      )
    );
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should call next if user has roles', async () => {
    mockReq.header.set('cookie', 'access_token=valid-token-with-roles');
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValueOnce({
      roles: ['admin'],
    });
    mockNext.mockResolvedValueOnce('next-result');

    const result = await grpcAuthInterceptor(mockNext)(mockReq);
    expect(result).toBe('next-result');
    expect(mockNext).toHaveBeenCalledWith(mockReq);
  });
});
