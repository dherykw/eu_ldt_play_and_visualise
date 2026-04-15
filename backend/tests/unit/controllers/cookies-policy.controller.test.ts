// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  createUserCookiesPolicy,
  findCookiePolicyByUserId,
  updateUserCookiesPolicy,
} from '../../../src/controllers/cookies-policy.controller';
import { authProvider } from '../../../src/providers/provider-resolver';
import {
  createUserCookiesPolicyService,
  findCookiePolicyByUserIdService,
  updateUserCookiesPolicyService,
} from '../../../src/services/cookies-policy.service';
import { CreateUserCookiesPolicyBody } from '../../../src/types/cookies-policy.types';
import { sanitizeResponse } from '../../../src/utils/sanitizeResponse';
import { ACCESS_TOKEN_MOCK } from '../../constants';

vi.mock('../../../src/services/cookies-policy.service');
vi.mock('../../../src/providers/provider-resolver');
vi.mock('../../../src/utils/sanitizeResponse');
vi.mock('../../../src/utils/errorUtils.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/utils/errorUtils')>();
  return {
    ...actual,
    serializeErrorForLogging: vi.fn(),
  };
});

const TEST_USER_ID = '123e4567-e89b-12d3-a456-426614174000';
const TEST_DIFFERENT_USER_ID = '999e4567-e89b-12d3-a456-426614174999';
const TEST_COOKIE_ID_1 = '550e8400-e29b-41d4-a716-446655440001';
const TEST_COOKIE_ID_2 = '550e8400-e29b-41d4-a716-446655440002';

describe('createUserCookiesPolicy', () => {
  let mockRequest: FastifyRequest<{ Body: CreateUserCookiesPolicyBody[] }>;
  let mockReply: FastifyReply;

  beforeEach(() => {
    mockRequest = {
      body: [
        {
          acceptance_datetime: new Date(),
          cookie_id: TEST_COOKIE_ID_1,
        },
        {
          acceptance_datetime: new Date(),
          cookie_id: TEST_COOKIE_ID_2,
        },
      ],
      cookies: {
        access_token: ACCESS_TOKEN_MOCK,
      },
      raw: {
        context: {},
      } as any,
    } as unknown as FastifyRequest<{ Body: CreateUserCookiesPolicyBody[] }>;

    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.clearAllMocks();
  });

  test('should create cookies policy successfully', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };
    const mockResult = [
      {
        acceptance_datetime: new Date(),
        cookie_id: TEST_COOKIE_ID_1,
        user_id: TEST_USER_ID,
      },
      {
        acceptance_datetime: new Date(),
        cookie_id: TEST_COOKIE_ID_2,
        user_id: TEST_USER_ID,
      },
    ];

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(createUserCookiesPolicyService).mockResolvedValue(mockResult);
    vi.mocked(sanitizeResponse).mockReturnValue(mockResult);

    await createUserCookiesPolicy(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(ACCESS_TOKEN_MOCK);
    expect(createUserCookiesPolicyService).toHaveBeenCalledWith(
      mockRequest.body,
      TEST_USER_ID
    );
    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_CREATED
    );
    expect(mockReply.send).toHaveBeenCalledWith(mockResult);
  });

  test('should return 400 when body is missing', async () => {
    mockRequest.body = undefined as any;

    await createUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating cookie policy',
      details: 'Body is required',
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
      error: 'Error creating cookie policy',
      details: 'User ID is required',
    });
  });

  test('should return 409 when cookie policy already exists', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };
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
    const mockUserInfo = { sub: TEST_USER_ID };
    const error = new Error('Some general error');

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(createUserCookiesPolicyService).mockRejectedValue(error);

    await createUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating cookie policy',
    });
  });

  test('should return 400 when invalid data in create', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };
    const error = new Error('Invalid data');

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
      details: 'Invalid data provided',
    });
  });

  test('should return 400 when cookie not found in create', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };
    const error = new Error('Cookie not found');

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
      details: 'The requested resource was not found',
    });
  });

  test('should return 400 when cookie not found in create - duplicate', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };
    const error = new Error('Cookie not found');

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
      details: 'The requested resource was not found',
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
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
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
        userId: TEST_USER_ID,
      },
      cookies: {
        access_token: ACCESS_TOKEN_MOCK,
      },
      raw: {
        context: {},
      } as any,
    } as unknown as FastifyRequest<{ Params: { userId: string } }>;

    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.clearAllMocks();
  });

  test('should return cookie policy when found', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };
    const mockResult = [
      {
        id: 1,
        user_id: TEST_USER_ID,
        cookie_id: TEST_COOKIE_ID_1,
        acceptance_datetime: new Date(),
      },
    ];
    const mockSanitizedResult = [
      {
        id: 1,
        user_id: TEST_USER_ID,
        cookie_id: TEST_COOKIE_ID_1,
        acceptance_datetime: new Date(),
      },
    ];

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(findCookiePolicyByUserIdService).mockResolvedValue(mockResult);
    vi.mocked(sanitizeResponse).mockReturnValue(mockSanitizedResult);

    await findCookiePolicyByUserId(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(ACCESS_TOKEN_MOCK);
    expect(findCookiePolicyByUserIdService).toHaveBeenCalledWith(TEST_USER_ID);
    expect(sanitizeResponse).toHaveBeenCalledWith(mockResult);
    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_OK
    );
    expect(mockReply.send).toHaveBeenCalledWith(mockSanitizedResult);
  });

  test('should return empty array when no policy found', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(findCookiePolicyByUserIdService).mockResolvedValue([]);

    await findCookiePolicyByUserId(mockRequest, mockReply);

    expect(sanitizeResponse).not.toHaveBeenCalled();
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
      error: 'Error finding user cookies policy',
      details: 'UserId is required',
    });
  });

  test('should return 400 when user is not authorized to access the policy', async () => {
    const mockUserInfo = { sub: TEST_DIFFERENT_USER_ID };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });

    await findCookiePolicyByUserId(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error finding user cookies policy',
      details: 'Unauthorized access to user cookies policy',
    });
  });

  test('should return 400 when service throws "User ID is required" error', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };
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
      details: 'A required field is missing',
    });
  });

  test('should return 500 for general errors', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };
    const error = new Error('Database connection error');

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(findCookiePolicyByUserIdService).mockRejectedValue(error);

    await findCookiePolicyByUserId(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error finding user cookies policy',
    });
  });

  test('should handle unknown errors', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(findCookiePolicyByUserIdService).mockRejectedValue(
      'Unknown error'
    );

    await findCookiePolicyByUserId(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error finding user cookies policy',
    });
  });
});

describe('updateUserCookiesPolicy', () => {
  let mockRequest: FastifyRequest<{ Body: CreateUserCookiesPolicyBody[] }>;
  let mockReply: FastifyReply;

  beforeEach(() => {
    mockRequest = {
      body: [
        {
          acceptance_datetime: new Date(),
          cookie_id: TEST_COOKIE_ID_1,
        },
      ],
      cookies: {
        access_token: ACCESS_TOKEN_MOCK,
      },
      raw: {
        context: {},
      } as any,
    } as unknown as FastifyRequest<{ Body: CreateUserCookiesPolicyBody[] }>;

    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.clearAllMocks();
  });

  test('should update cookies policy successfully', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };
    const mockResult = [
      {
        acceptance_datetime: new Date(),
        cookie_id: TEST_COOKIE_ID_1,
        user_id: TEST_USER_ID,
      },
    ];

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updateUserCookiesPolicyService).mockResolvedValue(mockResult);
    vi.mocked(sanitizeResponse).mockReturnValue(mockResult);

    await updateUserCookiesPolicy(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(ACCESS_TOKEN_MOCK);
    expect(updateUserCookiesPolicyService).toHaveBeenCalledWith(
      mockRequest.body,
      TEST_USER_ID
    );
    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_OK
    );
    expect(mockReply.send).toHaveBeenCalledWith(mockResult);
  });

  test('should return 400 when body is missing', async () => {
    mockRequest.body = undefined as any;

    await updateUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating cookie policy',
      details: 'Body is required',
    });
  });

  test('should return 401 when user ID is missing', async () => {
    const mockUserInfo = { sub: null };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });

    await updateUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating cookie policy',
      details: 'User ID is required',
    });
  });

  test('should return 400 when invalid data provided', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };
    const error = new Error('Invalid data');

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updateUserCookiesPolicyService).mockRejectedValue(error);

    await updateUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating cookie policy',
      details: 'Invalid data provided',
    });
  });

  test('should return 400 when cookie not found in update', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };
    const error = new Error('Cookie not found');

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updateUserCookiesPolicyService).mockRejectedValue(error);

    await updateUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating cookie policy',
      details: 'The requested resource was not found',
    });
  });

  test('should return 400 when cookie not found - duplicate', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };
    const error = new Error('Cookie not found');

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updateUserCookiesPolicyService).mockRejectedValue(error);

    await updateUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating cookie policy',
      details: 'The requested resource was not found',
    });
  });

  test('should return 500 for general errors', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };
    const error = new Error('Some general error');

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updateUserCookiesPolicyService).mockRejectedValue(error);

    await updateUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating cookie policy',
    });
  });

  test('should handle non-Error objects in update', async () => {
    const mockUserInfo = { sub: TEST_USER_ID };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updateUserCookiesPolicyService).mockRejectedValue('String error');

    await updateUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating cookie policy',
    });
  });
});
