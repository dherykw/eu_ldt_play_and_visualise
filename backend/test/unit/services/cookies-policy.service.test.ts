// import { describe, expect, test, vi } from 'vitest';
// import { CookiesPolicy } from '../../../src/models/cookies-policy.model';
// import { CookiesPolicyService } from '../../../src/services/cookies-policy.service';
// import { CreateUserCookiesPolicyBody } from '../../../src/types/cookies-policy.types';

// vi.mock('../../../src/models/cookies-policy.model');

// describe('CookiesPolicyService', () => {
//   test('Should create in the database the cookie policy accepted by the user', async () => {
//     const mockData: CreateUserCookiesPolicyBody = {
//       userId: '12345',
//       date: new Date().toISOString(),
//       content: 'I accept the cookie policies',
//       municipalityId: '67890',
//     };

//     (CookiesPolicy.create as any).mockResolvedValue(mockData);

//     const result = await CookiesPolicyService.createUserCookiesPolicy(mockData);
//     expect(result).toEqual(mockData);
//   });

//   test('Should throw an error if creation fails', async () => {
//     (CookiesPolicy.create as any).mockRejectedValue(new Error('DB Error'));

//     await expect(
//       CookiesPolicyService.createUserCookiesPolicy({
//         userId: '12345',
//         date: new Date().toISOString(),
//         content: 'I accept the cookie policies',
//         municipalityId: '67890',
//       })
//     ).rejects.toThrow('Error creating cookie policy: Error: DB Error');
//   });
// });

// describe('CookiesPolicyService - getUserCookiesPolicy', () => {
//   test('Should return cookie policy data for a given userId', async () => {
//     const mockData = {
//       user_id: '12345',
//       municipality_id: '67890',
//       content: 'I accept the cookie policies',
//       date: new Date().toISOString(),
//     };

//     (CookiesPolicy.findOne as any).mockResolvedValue(mockData);

//     const result = await CookiesPolicyService.getUserCookiesPolicy('12345');
//     expect(result).toEqual(mockData);
//   });

//   test('Should throw an error if something fails', async () => {
//     (CookiesPolicy.findOne as any).mockRejectedValue(new Error('DB Error'));

//     await expect(
//       CookiesPolicyService.getUserCookiesPolicy('12345')
//     ).rejects.toThrow('Error retrieving cookie policy: Error: DB Error');
//   });
// });

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CookiePolicy } from '../../../src/models/cookiePolicy.model';
import { CookiesPolicyService } from '../../../src/services/cookies-policy.service';
import { CreateUserCookiesPolicyBody } from '../../../src/types/cookies-policy.types';

// Mock the CookiePolicy model
vi.mock('../../../src/models/cookiePolicy.model', () => ({
  CookiePolicy: {
    create: vi.fn(),
    findOne: vi.fn(),
  },
}));

describe('CookiesPolicyService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createUserCookiesPolicy', () => {
    it('should create a cookie policy successfully', async () => {
      const cookiePolicy: CreateUserCookiesPolicyBody = {
        user_id: '123',
        accepted: true,
        preferences: { analytics: true, marketing: false },
      };

      vi.mocked(CookiePolicy.create).mockResolvedValue(cookiePolicy);

      const result =
        await CookiesPolicyService.createUserCookiesPolicy(cookiePolicy);

      expect(CookiePolicy.create).toHaveBeenCalledWith(cookiePolicy);
      expect(result).toEqual(cookiePolicy);
    });

    it('should throw an error if cookie policy creation fails', async () => {
      const cookiePolicy: CreateUserCookiesPolicyBody = {
        user_id: '123',
        accepted: true,
        preferences: { analytics: true, marketing: false },
      };

      const errorMessage = 'Database error';
      vi.mocked(CookiePolicy.create).mockRejectedValue(new Error(errorMessage));

      await expect(
        CookiesPolicyService.createUserCookiesPolicy(cookiePolicy)
      ).rejects.toThrow(`Error creating cookie policy: Error: ${errorMessage}`);
      expect(CookiePolicy.create).toHaveBeenCalledWith(cookiePolicy);
    });
  });

  describe('getUserCookiesPolicy', () => {
    it('should retrieve a cookie policy for a given user ID', async () => {
      const userId = '123';
      const cookiePolicy = {
        user_id: userId,
        accepted: true,
        preferences: { analytics: true, marketing: false },
      };

      vi.mocked(CookiePolicy.findOne).mockResolvedValue(cookiePolicy);

      const result = await CookiesPolicyService.getUserCookiesPolicy(userId);

      expect(CookiePolicy.findOne).toHaveBeenCalledWith({
        where: { user_id: userId },
        raw: true,
      });
      expect(result).toEqual(cookiePolicy);
    });

    it('should return null if no cookie policy is found', async () => {
      const userId = '123';

      vi.mocked(CookiePolicy.findOne).mockResolvedValue(null);

      const result = await CookiesPolicyService.getUserCookiesPolicy(userId);

      expect(CookiePolicy.findOne).toHaveBeenCalledWith({
        where: { user_id: userId },
        raw: true,
      });
      expect(result).toBeNull();
    });

    it('should throw an error if retrieving cookie policy fails', async () => {
      const userId = '123';
      const errorMessage = 'Database error';
      vi.mocked(CookiePolicy.findOne).mockRejectedValue(
        new Error(errorMessage)
      );

      await expect(
        CookiesPolicyService.getUserCookiesPolicy(userId)
      ).rejects.toThrow(
        `Error retrieving cookie policy: Error: ${errorMessage}`
      );
      expect(CookiePolicy.findOne).toHaveBeenCalledWith({
        where: { user_id: userId },
        raw: true,
      });
    });
  });
});
