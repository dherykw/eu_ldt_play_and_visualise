import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CookiePolicy } from '../../../src/models/cookiePolicy.model';
import { CookiesPolicyService } from '../../../src/services/cookies-policy.service';
import { CreateUserCookiesPolicyBody } from '../../../src/types/cookies-policy.types';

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
