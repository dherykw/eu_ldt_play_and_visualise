import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Cookie } from '../../../src/models/cookie.model';
import { CookiesService } from '../../../src/services/cookies.service';

vi.mock('../../../src/models/cookie.model', () => ({
  Cookie: {
    findAll: vi.fn(),
  },
}));

describe('CookiesService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getCookies', () => {
    it('should return a list of cookies when successful', async () => {
      const mockCookies = [{ id: 1, name: 'Chocolate Chip' }];
      (Cookie.findAll as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
        mockCookies
      );

      const result = await CookiesService.getCookies();

      expect(Cookie.findAll).toHaveBeenCalled();
      expect(result).toEqual(mockCookies);
    });

    it('should throw an error when findAll fails', async () => {
      const error = new Error('DB error');
      (Cookie.findAll as unknown as ReturnType<typeof vi.fn>).mockRejectedValue(
        error
      );

      await expect(CookiesService.getCookies()).rejects.toThrow(
        `Error retrieving cookies: ${error}`
      );
    });
  });
});
