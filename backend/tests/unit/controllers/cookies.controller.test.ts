// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import type { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { findAllCookies } from '../../../src/controllers/cookies.controller';
import { findCookiesService } from '../../../src/services/cookies.service';

vi.mock('../../../src/services/cookies.service', () => ({
  findCookiesService: vi.fn(),
}));

vi.mock('../../../src/utils/errorUtils.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/utils/errorUtils')>();
  return {
    ...actual,
    serializeErrorForLogging: vi.fn(),
  };
});

const mockReply = {
  status: vi.fn().mockReturnThis(),
  send: vi.fn().mockReturnThis(),
} as unknown as FastifyReply;

const mockRequest = {
  raw: {
    context: {},
  } as any,
} as FastifyRequest;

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

    it('should handle database connection errors and return status 500', async () => {
      const connectionError = new Error('Connection refused to database');
      vi.mocked(findCookiesService).mockRejectedValue(connectionError);

      await findAllCookies(mockRequest, mockReply);

      expect(findCookiesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error finding cookies',
      });
    });

    it('should handle timeout errors and return status 500', async () => {
      const timeoutError = new Error('Query timeout exceeded');
      vi.mocked(findCookiesService).mockRejectedValue(timeoutError);

      await findAllCookies(mockRequest, mockReply);

      expect(findCookiesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error finding cookies',
      });
    });

    it('should handle validation errors and return status 500', async () => {
      const validationError = new Error(
        'SequelizeValidationError: Invalid data'
      );
      vi.mocked(findCookiesService).mockRejectedValue(validationError);

      await findAllCookies(mockRequest, mockReply);

      expect(findCookiesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error finding cookies',
      });
    });

    it('should handle unexpected errors and return status 500', async () => {
      const unknownError = new Error('Some unexpected error');
      vi.mocked(findCookiesService).mockRejectedValue(unknownError);

      await findAllCookies(mockRequest, mockReply);

      expect(findCookiesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error finding cookies',
      });
    });

    it('should handle non-Error rejections and return status 500', async () => {
      const nonErrorObject = 'String error';
      vi.mocked(findCookiesService).mockRejectedValue(nonErrorObject);

      await findAllCookies(mockRequest, mockReply);

      expect(findCookiesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error finding cookies',
      });
    });
  });
});
