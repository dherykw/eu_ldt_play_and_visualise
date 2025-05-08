import type { FastifyReply, FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CookiesController } from '../../../src/controllers/cookies.controller';
import { CookiesService } from '../../../src/services/cookies.service';

vi.mock('../../../src/services/cookies.service', () => ({
  CookiesService: {
    getCookies: vi.fn(),
  },
}));

const mockReply = {
  status: vi.fn().mockReturnThis(),
  send: vi.fn().mockReturnThis(),
} as unknown as FastifyReply;

const mockRequest = {} as FastifyRequest;

describe('CookiesController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getCookies', () => {
    it('should return cookies successfully with status 200', async () => {
      const mockCookies = [{ id: 1, name: 'Chocolate Chip' }];
      CookiesService.getCookies.mockResolvedValue(mockCookies);

      await CookiesController.getCookies(mockRequest, mockReply);

      expect(CookiesService.getCookies).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Cookies retrieved successfully',
        data: mockCookies,
      });
    });

    it('should handle errors and return status 400', async () => {
      const error = new Error('Failed to fetch cookies');
      CookiesService.getCookies.mockRejectedValue(error);

      await CookiesController.getCookies(mockRequest, mockReply);

      expect(CookiesService.getCookies).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Unexpected Error',
        err: error,
      });
    });
  });
});
