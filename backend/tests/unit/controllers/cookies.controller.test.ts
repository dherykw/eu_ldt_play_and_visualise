import type { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { findAllCookies } from '../../../src/controllers/cookies.controller';
import { findCookiesService } from '../../../src/services/cookies.service';

vi.mock('../../../src/services/cookies.service', () => ({
  findCookiesService: vi.fn(),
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

  describe('findAllCookies', () => {
    it('should return cookies successfully with status 200', async () => {
      const mockCookies = [
        { id: '1', name: 'Cookie 1', content: 'Content 1' },
        { id: '2', name: 'Cookie 2', content: 'Content 2' },
      ] as any;
      vi.mocked(findCookiesService).mockResolvedValue(mockCookies);

      await findAllCookies(mockRequest, mockReply);

      expect(findCookiesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalledWith(mockCookies);
    });

    it('should handle database connection errors and return status 503', async () => {
      const connectionError = new Error('Connection refused to database');
      vi.mocked(findCookiesService).mockRejectedValue(connectionError);

      await findAllCookies(mockRequest, mockReply);

      expect(findCookiesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_SERVICE_UNAVAILABLE
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Database connection error',
        details: 'Service temporarily unavailable',
      });
    });

    it('should handle timeout errors and return status 408', async () => {
      const timeoutError = new Error('Query timeout exceeded');
      vi.mocked(findCookiesService).mockRejectedValue(timeoutError);

      await findAllCookies(mockRequest, mockReply);

      expect(findCookiesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_REQUEST_TIMEOUT
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Request timeout',
        details: 'The request took too long to process',
      });
    });

    it('should handle Sequelize validation errors and return status 400', async () => {
      const validationError = new Error(
        'SequelizeValidationError: Invalid data'
      );
      vi.mocked(findCookiesService).mockRejectedValue(validationError);

      await findAllCookies(mockRequest, mockReply);

      expect(findCookiesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Data validation error',
        details: 'SequelizeValidationError: Invalid data',
      });
    });

    it('should handle unknown errors and return status 500', async () => {
      const unknownError = new Error('Some unexpected error');
      vi.mocked(findCookiesService).mockRejectedValue(unknownError);

      await findAllCookies(mockRequest, mockReply);

      expect(findCookiesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error finding cookies',
        details: 'Some unexpected error',
      });
    });

    it('should handle non-Error objects and return status 500', async () => {
      const nonErrorObject = 'String error';
      vi.mocked(findCookiesService).mockRejectedValue(nonErrorObject);

      await findAllCookies(mockRequest, mockReply);

      expect(findCookiesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error finding cookies',
        details: 'Unknown error',
      });
    });
  });
});
