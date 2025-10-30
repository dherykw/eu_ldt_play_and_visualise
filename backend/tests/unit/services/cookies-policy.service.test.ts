// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { CookiePolicy } from '../../../src/models/cookiePolicy.model';
import {
  createUserCookiesPolicyService,
  findCookiePolicyByUserIdService,
} from '../../../src/services/cookies-policy.service';
import { CreateUserCookiesPolicyBody } from '../../../src/types/cookies-policy.types';

vi.mock('../../../src/models/cookie.model', () => ({
  Cookie: {
    findAll: vi.fn(),
  },
}));

vi.mock('../../../src/models/cookiePolicy.model', () => ({
  CookiePolicy: {
    bulkCreate: vi.fn(),
    findOne: vi.fn(),
  },
}));

describe('createUserCookiesPolicyService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('should create cookies policy successfully when no existing policy exists', async () => {
    const { Cookie } = await import('../../../src/models/cookie.model');

    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
        acceptance_datetime: new Date('2025-01-01'),
        cookie_id: 'cookie-1',
      },
      {
        acceptance_datetime: new Date('2025-01-02'),
        cookie_id: 'cookie-2',
      },
    ];
    const userId = 'user-123';

    const expectedCookiePolicies = [
      {
        acceptance_datetime: new Date('2025-01-01'),
        cookie_id: 'cookie-1',
        user_id: 'user-123',
      },
      {
        acceptance_datetime: new Date('2025-01-02'),
        cookie_id: 'cookie-2',
        user_id: 'user-123',
      },
    ];

    vi.mocked(Cookie.findAll).mockResolvedValue([
      { dataValues: { id: 'cookie-1' } },
      { dataValues: { id: 'cookie-2' } },
    ] as any);

    vi.mocked(CookiePolicy.findOne).mockResolvedValue(null);
    vi.mocked(CookiePolicy.bulkCreate).mockResolvedValue(
      expectedCookiePolicies as any
    );

    const result = await createUserCookiesPolicyService(mockBody, userId);

    expect(Cookie.findAll).toHaveBeenCalledWith({
      where: { id: ['cookie-1', 'cookie-2'] },
      attributes: ['id'],
    });
    expect(CookiePolicy.findOne).toHaveBeenCalledWith({
      where: { user_id: userId },
    });
    expect(CookiePolicy.bulkCreate).toHaveBeenCalledWith(
      expectedCookiePolicies
    );
    expect(result).toEqual(expectedCookiePolicies);
  });

  test('should throw error when userId is not provided', async () => {
    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
        acceptance_datetime: new Date(),
        cookie_id: 'cookie-1',
      },
    ];

    await expect(createUserCookiesPolicyService(mockBody, '')).rejects.toThrow(
      'Invalid data'
    );

    await expect(
      createUserCookiesPolicyService(mockBody, null as any)
    ).rejects.toThrow('Invalid data');
  });

  test('should throw error when body is empty', async () => {
    const userId = 'user-123';

    await expect(createUserCookiesPolicyService([], userId)).rejects.toThrow(
      'Invalid data'
    );
  });

  test('should throw error when cookie policy already exists for user', async () => {
    const { Cookie } = await import('../../../src/models/cookie.model');

    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
        acceptance_datetime: new Date(),
        cookie_id: 'cookie-1',
      },
    ];
    const userId = 'user-123';

    const existingPolicy = {
      id: 1,
      user_id: userId,
      cookie_id: 'existing-cookie',
      acceptance_datetime: new Date(),
    };

    vi.mocked(Cookie.findAll).mockResolvedValue([{ id: 'cookie-1' }] as any);

    vi.mocked(CookiePolicy.findOne).mockResolvedValue(existingPolicy as any);

    await expect(
      createUserCookiesPolicyService(mockBody, userId)
    ).rejects.toThrow('Cookie policy already accepted for this user');

    expect(Cookie.findAll).not.toHaveBeenCalled();
    expect(CookiePolicy.findOne).toHaveBeenCalledWith({
      where: { user_id: userId },
    });
    expect(CookiePolicy.bulkCreate).not.toHaveBeenCalled();
  });

  test('should throw error when bulkCreate fails', async () => {
    const { Cookie } = await import('../../../src/models/cookie.model');

    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
        acceptance_datetime: new Date(),
        cookie_id: 'cookie-1',
      },
    ];
    const userId = 'user-123';

    vi.mocked(Cookie.findAll).mockResolvedValue([
      { dataValues: { id: 'cookie-1' } },
    ] as any);
    vi.mocked(CookiePolicy.findOne).mockResolvedValue(null);
    vi.mocked(CookiePolicy.bulkCreate).mockRejectedValue(
      new Error('Database error')
    );

    await expect(
      createUserCookiesPolicyService(mockBody, userId)
    ).rejects.toThrow('Error creating cookie policies: Error: Database error');

    expect(Cookie.findAll).toHaveBeenCalledWith({
      where: { id: ['cookie-1'] },
      attributes: ['id'],
    });
    expect(CookiePolicy.findOne).toHaveBeenCalledWith({
      where: { user_id: userId },
    });
    expect(CookiePolicy.bulkCreate).toHaveBeenCalled();
  });

  test('should handle non-Error objects thrown by bulkCreate', async () => {
    const { Cookie } = await import('../../../src/models/cookie.model');

    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
        acceptance_datetime: new Date(),
        cookie_id: 'cookie-1',
      },
    ];
    const userId = 'user-123';

    vi.mocked(Cookie.findAll).mockResolvedValue([
      { dataValues: { id: 'cookie-1' } },
    ] as any);
    vi.mocked(CookiePolicy.findOne).mockResolvedValue(null);
    vi.mocked(CookiePolicy.bulkCreate).mockRejectedValue('String error');

    await expect(
      createUserCookiesPolicyService(mockBody, userId)
    ).rejects.toThrow('Error creating cookie policies: String error');
  });
});

describe('findCookiePolicyByUserIdService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('should return cookie policy when found', async () => {
    const userId = 'user-123';
    const mockCookiePolicyData = {
      id: 1,
      user_id: userId,
      cookie_id: 'cookie-1',
      acceptance_datetime: new Date('2025-01-01'),
    };

    const mockCookiePolicy = {
      dataValues: mockCookiePolicyData,
    };

    vi.mocked(CookiePolicy.findOne).mockResolvedValue(mockCookiePolicy as any);

    const result = await findCookiePolicyByUserIdService(userId);

    expect(CookiePolicy.findOne).toHaveBeenCalledWith({
      where: { user_id: userId },
    });
    expect(result).toEqual(mockCookiePolicyData);
  });

  test('should return null when no cookie policy is found', async () => {
    const userId = 'user-123';

    vi.mocked(CookiePolicy.findOne).mockResolvedValue(null);

    const result = await findCookiePolicyByUserIdService(userId);

    expect(CookiePolicy.findOne).toHaveBeenCalledWith({
      where: { user_id: userId },
    });
    expect(result).toBeNull();
  });

  test('should throw error when userId is not provided', async () => {
    await expect(findCookiePolicyByUserIdService('')).rejects.toThrow(
      'User ID is required'
    );

    await expect(findCookiePolicyByUserIdService(null as any)).rejects.toThrow(
      'User ID is required'
    );

    await expect(
      findCookiePolicyByUserIdService(undefined as any)
    ).rejects.toThrow('User ID is required');

    expect(CookiePolicy.findOne).not.toHaveBeenCalled();
  });

  test('should propagate database errors', async () => {
    const userId = 'user-123';
    const dbError = new Error('Database connection failed');

    vi.mocked(CookiePolicy.findOne).mockRejectedValue(dbError);

    await expect(findCookiePolicyByUserIdService(userId)).rejects.toThrow(
      'Database connection failed'
    );

    expect(CookiePolicy.findOne).toHaveBeenCalledWith({
      where: { user_id: userId },
    });
  });
});
