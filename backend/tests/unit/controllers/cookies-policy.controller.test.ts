// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  createUserCookiesPolicy,
  findCookiePolicyByUserId,
} from '../../../src/controllers/cookies-policy.controller';
import { authProvider } from '../../../src/providers/provider-resolver';
import {
  createUserCookiesPolicyService,
  findCookiePolicyByUserIdService,
} from '../../../src/services/cookies-policy.service';
import { CreateUserCookiesPolicyBody } from '../../../src/types/cookies-policy.types';
import { sanitizeResponse } from '../../../src/utils/sanitizeResponse';
import { ACCESS_TOKEN_MOCK } from '../../constants';

vi.mock('../../../src/services/cookies-policy.service');
vi.mock('../../../src/providers/provider-resolver');
vi.mock('../../../src/utils/sanitizeResponse');

describe('createUserCookiesPolicy', () => {
  let mockRequest: FastifyRequest<{ Body: CreateUserCookiesPolicyBody[] }>;
  let mockReply: FastifyReply;

  beforeEach(() => {
    mockRequest = {
      body: [
        {
          acceptance_datetime: new Date(),
          cookie_id: 'cookie-1',
        },
        {
          acceptance_datetime: new Date(),
          cookie_id: 'cookie-2',
        },
      ],
      cookies: {
        access_token: ACCESS_TOKEN_MOCK,
      },
    } as unknown as FastifyRequest<{ Body: CreateUserCookiesPolicyBody[] }>;

    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.clearAllMocks();
  });

  test('should create cookies policy successfully', async () => {
    const mockUserInfo = { sub: 'user-123' };
    const mockResult = [
      {
        acceptance_datetime: new Date(),
        cookie_id: 'cookie-1',
        user_id: 'user-123',
      },
      {
        acceptance_datetime: new Date(),
        cookie_id: 'cookie-2',
        user_id: 'user-123',
      },
    ];

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(createUserCookiesPolicyService).mockResolvedValue(mockResult);

    await createUserCookiesPolicy(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(ACCESS_TOKEN_MOCK);
    expect(createUserCookiesPolicyService).toHaveBeenCalledWith(
      mockRequest.body,
      'user-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_CREATED
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      data: mockResult,
    });
  });

  test('should return 400 when body is missing', async () => {
    mockRequest.body = undefined as any;

    await createUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Body is required',
    });
  });

  test('should return 401 when user ID is missing', async () => {
    const mockUserInfo = { sub: null };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });

    await createUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'User ID is required',
    });
  });

  test('should return 409 when cookie policy already exists', async () => {
    const mockUserInfo = { sub: 'user-123' };
    const error = new Error('Cookie policy already accepted');

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(createUserCookiesPolicyService).mockRejectedValue(error);

    await createUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_CONFLICT
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating cookie policy',
      details: 'Cookie policy already accepted',
    });
  });

  test('should return 500 for general errors', async () => {
    const mockUserInfo = { sub: 'user-123' };
    const error = new Error('Some general error');

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(createUserCookiesPolicyService).mockRejectedValue(error);

    await createUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating cookie policy',
    });
  });

  test('should handle unknown errors', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(createUserCookiesPolicyService).mockRejectedValue(
      'Unknown error'
    );

    await createUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating cookie policy',
    });
  });
});

describe('findCookiePolicyByUserId', () => {
  let mockRequest: FastifyRequest<{ Params: { userId: string } }>;
  let mockReply: FastifyReply;

  beforeEach(() => {
    mockRequest = {
      params: {
        userId: 'user-123',
      },
      cookies: {
        access_token: ACCESS_TOKEN_MOCK,
      },
    } as unknown as FastifyRequest<{ Params: { userId: string } }>;

    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.clearAllMocks();
  });

  test('should return cookie policy when found', async () => {
    const mockUserInfo = { sub: 'user-123' };
    const mockResult = {
      id: 1,
      user_id: 'user-123',
      cookie_id: 'cookie-1',
      acceptance_datetime: new Date(),
    };
    const mockSanitizedResult = {
      id: 1,
      user_id: 'user-123',
      cookie_id: 'cookie-1',
      acceptance_datetime: new Date(),
    };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(findCookiePolicyByUserIdService).mockResolvedValue(mockResult);
    vi.mocked(sanitizeResponse).mockReturnValue(mockSanitizedResult);

    await findCookiePolicyByUserId(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(ACCESS_TOKEN_MOCK);
    expect(findCookiePolicyByUserIdService).toHaveBeenCalledWith('user-123');
    expect(sanitizeResponse).toHaveBeenCalledWith(mockResult);
    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_OK
    );
    expect(mockReply.send).toHaveBeenCalledWith([mockSanitizedResult]);
  });

  test('should return empty array when no policy found', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(findCookiePolicyByUserIdService).mockResolvedValue(null);
    vi.mocked(sanitizeResponse).mockReturnValue(null);

    await findCookiePolicyByUserId(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_OK
    );
    expect(mockReply.send).toHaveBeenCalledWith([]);
  });

  test('should return 400 when userId is missing', async () => {
    mockRequest.params.userId = '';

    await findCookiePolicyByUserId(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'UserId is required',
    });
  });

  test('should return 401 when user is not authorized to access the policy', async () => {
    const mockUserInfo = { sub: 'different-user' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });

    await findCookiePolicyByUserId(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Unauthorized access to user cookies policy',
    });
  });

  test('should return 400 when service throws "User ID is required" error', async () => {
    const mockUserInfo = { sub: 'user-123' };
    const error = new Error('User ID is required');

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(findCookiePolicyByUserIdService).mockRejectedValue(error);

    await findCookiePolicyByUserId(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error finding user cookies policy',
      details: 'User ID is required',
    });
  });

  test('should return 500 for general errors', async () => {
    const mockUserInfo = { sub: 'user-123' };
    const error = new Error('Database connection error');

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(findCookiePolicyByUserIdService).mockRejectedValue(error);

    await findCookiePolicyByUserId(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error finding user cookies policy',
    });
  });

  test('should handle unknown errors', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(findCookiePolicyByUserIdService).mockRejectedValue(
      'Unknown error'
    );

    await findCookiePolicyByUserId(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error finding user cookies policy',
    });
  });
});
