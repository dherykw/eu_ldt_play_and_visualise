// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { Cookie } from '../../../src/models/cookie.model';
import { CookiePolicy } from '../../../src/models/cookiePolicy.model';
import {
  createUserCookiesPolicyService,
  findCookiePolicyByUserIdService,
  updateUserCookiesPolicyService,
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
    findAll: vi.fn(),
    destroy: vi.fn(),
  },
}));

describe('createUserCookiesPolicyService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('should create cookies policy successfully when no existing policy exists', async () => {
    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
        cookie_id: 'cookie-1',
      },
      {
        cookie_id: 'cookie-2',
      },
    ];
    const userId = 'user-123';

    vi.mocked(Cookie.findAll).mockResolvedValue([
      { dataValues: { id: 'cookie-1' } },
      { dataValues: { id: 'cookie-2' } },
    ] as any);

    vi.mocked(CookiePolicy.findOne).mockResolvedValue(null);
    vi.mocked(CookiePolicy.bulkCreate).mockResolvedValue([] as any);

    await createUserCookiesPolicyService(mockBody, userId);

    expect(Cookie.findAll).toHaveBeenCalledWith({
      where: { id: ['cookie-1', 'cookie-2'] },
      attributes: ['id'],
    });
    expect(CookiePolicy.findOne).toHaveBeenCalledWith({
      where: { user_id: userId },
    });
    expect(CookiePolicy.bulkCreate).toHaveBeenCalledWith([
      {
        cookie_id: 'cookie-1',
        acceptance_datetime: expect.any(Date),
        user_id: 'user-123',
      },
      {
        cookie_id: 'cookie-2',
        acceptance_datetime: expect.any(Date),
        user_id: 'user-123',
      },
    ]);
  });

  test('should throw error when userId is not provided', async () => {
    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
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
    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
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
    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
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
    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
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

  test('should throw error when cookie not found in create', async () => {
    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
        cookie_id: 'invalid-cookie-id',
      },
    ];
    const userId = 'user-123';

    vi.mocked(Cookie.findAll).mockResolvedValue([]);
    vi.mocked(CookiePolicy.findOne).mockResolvedValue(null);

    await expect(
      createUserCookiesPolicyService(mockBody, userId)
    ).rejects.toThrow('Cookie not found');

    expect(Cookie.findAll).toHaveBeenCalledWith({
      where: { id: ['invalid-cookie-id'] },
      attributes: ['id'],
    });
    expect(CookiePolicy.findOne).toHaveBeenCalledWith({
      where: { user_id: userId },
    });
    expect(CookiePolicy.bulkCreate).not.toHaveBeenCalled();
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

    vi.mocked(CookiePolicy.findAll).mockResolvedValue([
      mockCookiePolicy,
    ] as any);

    const result = await findCookiePolicyByUserIdService(userId);

    expect(CookiePolicy.findAll).toHaveBeenCalledWith({
      where: { user_id: userId },
    });
    expect(result).toEqual([mockCookiePolicyData]);
  });

  test('should return empty array when no cookie policy is found', async () => {
    const userId = 'user-123';

    vi.mocked(CookiePolicy.findAll).mockResolvedValue([]);

    const result = await findCookiePolicyByUserIdService(userId);

    expect(CookiePolicy.findAll).toHaveBeenCalledWith({
      where: { user_id: userId },
    });
    expect(result).toEqual([]);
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

    expect(CookiePolicy.findAll).not.toHaveBeenCalled();
  });

  test('should propagate database errors', async () => {
    const userId = 'user-123';
    const dbError = new Error('Database connection failed');

    vi.mocked(CookiePolicy.findAll).mockRejectedValue(dbError);

    await expect(findCookiePolicyByUserIdService(userId)).rejects.toThrow(
      'Database connection failed'
    );

    expect(CookiePolicy.findAll).toHaveBeenCalledWith({
      where: { user_id: userId },
    });
  });
});

describe('updateUserCookiesPolicyService', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test('should keep existing cookie and add new one', async () => {
    const mockBody: CreateUserCookiesPolicyBody[] = [
      { cookie_id: 'cookie-1' },
      { cookie_id: 'cookie-2' },
    ];
    const userId = 'user-123';
    const oldDate = new Date('2025-01-01');

    const existingPolicies = [
      {
        dataValues: {
          id: 1,
          cookie_id: 'cookie-1',
          acceptance_datetime: oldDate,
          user_id: userId,
        },
      },
    ];

    const finalPolicies = [
      {
        dataValues: {
          id: 1,
          cookie_id: 'cookie-1',
          acceptance_datetime: oldDate,
          user_id: userId,
        },
      },
      {
        dataValues: {
          id: 2,
          cookie_id: 'cookie-2',
          acceptance_datetime: new Date(),
          user_id: userId,
        },
      },
    ];

    vi.mocked(Cookie.findAll).mockResolvedValue([
      { dataValues: { id: 'cookie-1' } },
      { dataValues: { id: 'cookie-2' } },
    ] as any);
    vi.mocked(CookiePolicy.findAll)
      .mockResolvedValueOnce(existingPolicies as any)
      .mockResolvedValueOnce(finalPolicies as any);
    vi.mocked(CookiePolicy.bulkCreate).mockResolvedValue([] as any);

    const result = await updateUserCookiesPolicyService(mockBody, userId);

    const bulkCreateArg = vi.mocked(CookiePolicy.bulkCreate).mock.calls[0][0];
    expect(bulkCreateArg).toHaveLength(1);
    expect(bulkCreateArg[0]).toMatchObject({
      cookie_id: 'cookie-2',
      user_id: userId,
    });
    expect(result).toHaveLength(2);
    expect(result[0].cookie_id).toBe('cookie-1');
    expect(result[0].acceptance_datetime).toEqual(oldDate);
    expect(result[1].cookie_id).toBe('cookie-2');
  });

  test('should throw error when userId is not provided', async () => {
    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
        cookie_id: 'cookie-1',
      },
    ];

    await expect(updateUserCookiesPolicyService(mockBody, '')).rejects.toThrow(
      'Invalid data'
    );

    await expect(
      updateUserCookiesPolicyService(mockBody, null as any)
    ).rejects.toThrow('Invalid data');
  });

  test('should throw error when body is empty', async () => {
    const userId = 'user-123';

    await expect(updateUserCookiesPolicyService([], userId)).rejects.toThrow(
      'Invalid data'
    );
  });

  test('should throw error when cookie not found', async () => {
    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
        cookie_id: 'invalid-cookie',
      },
    ];
    const userId = 'user-123';

    vi.mocked(Cookie.findAll).mockResolvedValue([]);

    await expect(
      updateUserCookiesPolicyService(mockBody, userId)
    ).rejects.toThrow('Cookie not found');

    expect(Cookie.findAll).toHaveBeenCalledWith({
      where: { id: ['invalid-cookie'] },
      attributes: ['id'],
    });
  });

  test('should delete cookie not sent in update', async () => {
    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
        cookie_id: 'cookie-1',
      },
    ];
    const userId = 'user-123';
    const oldDate1 = new Date('2025-01-01');
    const oldDate2 = new Date('2025-01-02');

    const existingPolicies = [
      {
        dataValues: {
          id: 1,
          cookie_id: 'cookie-1',
          acceptance_datetime: oldDate1,
          user_id: 'user-123',
        },
      },
      {
        dataValues: {
          id: 2,
          cookie_id: 'cookie-2',
          acceptance_datetime: oldDate2,
          user_id: 'user-123',
        },
      },
    ];

    const finalPolicies = [
      {
        dataValues: {
          id: 1,
          cookie_id: 'cookie-1',
          acceptance_datetime: oldDate1,
          user_id: 'user-123',
        },
      },
    ];

    vi.mocked(Cookie.findAll).mockResolvedValue([
      { dataValues: { id: 'cookie-1' } },
    ] as any);
    vi.mocked(CookiePolicy.findAll)
      .mockResolvedValueOnce(existingPolicies as any)
      .mockResolvedValueOnce(finalPolicies as any);
    vi.mocked(CookiePolicy.destroy).mockResolvedValue(1 as any);

    const result = await updateUserCookiesPolicyService(mockBody, userId);

    expect(CookiePolicy.destroy).toHaveBeenCalledWith({
      where: {
        user_id: userId,
        cookie_id: ['cookie-2'],
      },
    });
    expect(CookiePolicy.bulkCreate).not.toHaveBeenCalled();
    expect(result).toHaveLength(1);
    expect(result[0].cookie_id).toBe('cookie-1');
    expect(result[0].acceptance_datetime).toEqual(oldDate1);
  });

  test('should keep all when re-sending existing cookies', async () => {
    const mockBody: CreateUserCookiesPolicyBody[] = [
      { cookie_id: 'cookie-1' },
      { cookie_id: 'cookie-2' },
    ];
    const userId = 'user-123';
    const oldDate1 = new Date('2025-01-01');
    const oldDate2 = new Date('2025-01-02');

    const existingPolicies = [
      {
        dataValues: {
          id: 1,
          cookie_id: 'cookie-1',
          acceptance_datetime: oldDate1,
          user_id: 'user-123',
        },
      },
      {
        dataValues: {
          id: 2,
          cookie_id: 'cookie-2',
          acceptance_datetime: oldDate2,
          user_id: 'user-123',
        },
      },
    ];

    vi.mocked(Cookie.findAll).mockResolvedValueOnce([
      { dataValues: { id: 'cookie-1' } },
      { dataValues: { id: 'cookie-2' } },
    ] as any);
    vi.mocked(CookiePolicy.findAll)
      .mockResolvedValueOnce(existingPolicies as any)
      .mockResolvedValueOnce(existingPolicies as any);

    const result = await updateUserCookiesPolicyService(mockBody, userId);

    expect(CookiePolicy.destroy).not.toHaveBeenCalled();
    expect(CookiePolicy.bulkCreate).not.toHaveBeenCalled();
    expect(result).toHaveLength(2);
    expect(result[0].cookie_id).toBe('cookie-1');
    expect(result[0].acceptance_datetime).toEqual(oldDate1);
    expect(result[1].cookie_id).toBe('cookie-2');
    expect(result[1].acceptance_datetime).toEqual(oldDate2);
  });

  test('should throw error when bulkCreate fails', async () => {
    const mockBody: CreateUserCookiesPolicyBody[] = [
      {
        cookie_id: 'cookie-1',
      },
    ];
    const userId = 'user-123';

    vi.mocked(Cookie.findAll).mockResolvedValue([
      { dataValues: { id: 'cookie-1' } },
    ] as any);
    vi.mocked(CookiePolicy.findAll).mockResolvedValue([]);
    vi.mocked(CookiePolicy.bulkCreate).mockRejectedValue(
      new Error('Database error')
    );

    await expect(
      updateUserCookiesPolicyService(mockBody, userId)
    ).rejects.toThrow('Error updating cookie policies: Error: Database error');
  });
});
