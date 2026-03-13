// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '@fastify/cookie';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const TEST_API_KEY = `api-key-${Date.now()}`;

const mockNotificationsServiceCreateNotification = vi.fn();
vi.doMock('../../../src/services/notifications.service.js', () => ({
  NotificationsService: {
    createNotification: mockNotificationsServiceCreateNotification,
  },
}));

vi.doMock('../../../src/utils/errorUtils.js', () => ({
  serializeErrorForLogging: vi.fn(),
}));

describe('Notifications Controller', () => {
  let mockRequest: Partial<FastifyRequest>;
  let mockReply: Partial<FastifyReply>;
  let mockSend: ReturnType<typeof vi.fn>;
  let mockCode: FastifyReply['code'];
  let mockStatus: FastifyReply['status'];
  let createNotificationController: typeof import('../../../src/controllers/notifications.controller.js').createNotification;

  beforeEach(async () => {
    mockSend = vi.fn();
    mockCode = vi
      .fn()
      .mockReturnValue({ send: mockSend }) as unknown as FastifyReply['code'];
    mockStatus = vi
      .fn()
      .mockReturnValue({ send: mockSend }) as unknown as FastifyReply['status'];
    mockReply = {
      code: mockCode,
      status: mockStatus,
    };
    mockRequest = {
      log: {
        warn: vi.fn(),
        error: vi.fn(),
      } as any,
      params: {
        DATALAYER_ID: '550e8400-e29b-41d4-a716-446655440000', // Valid UUID
        API_KEY: TEST_API_KEY,
      },
      body: {
        test: 'payload',
      },
      cookies: {},
      headers: {},
      raw: {
        context: {},
      } as any,
    };
    vi.clearAllMocks();
    mockNotificationsServiceCreateNotification.mockReset();
    const controllerModule = await import(
      '../../../src/controllers/notifications.controller.js'
    );
    createNotificationController = controllerModule.createNotification;
  });

  describe('createNotification', () => {
    it('should return HTTP 200 and success message on successful notification creation', async () => {
      mockNotificationsServiceCreateNotification.mockResolvedValue(undefined);

      await createNotificationController(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply
      );

      expect(mockNotificationsServiceCreateNotification).toHaveBeenCalledWith(
        '550e8400-e29b-41d4-a716-446655440000',
        TEST_API_KEY,
        { test: 'payload' },
        expect.any(Date)
      );
      expect(mockCode).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(mockSend).toHaveBeenCalledWith({
        message: 'Notification received',
      });
    });

    it('should return HTTP 400 when DATALAYER_ID is not a valid UUID', async () => {
      mockRequest.params = {
        DATALAYER_ID: 'invalid-uuid',
        API_KEY: TEST_API_KEY,
      };

      await createNotificationController(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply
      );

      expect(mockNotificationsServiceCreateNotification).not.toHaveBeenCalled();
      expect(mockStatus).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockSend).toHaveBeenCalledWith({
        error: 'Error checking data source dependencies',
        details: 'dataLayerId is required',
      });
    });

    it('should return HTTP 400 when data layer is not found for the provided dataLayerId and API key', async () => {
      mockNotificationsServiceCreateNotification.mockRejectedValue(
        new Error('Invalid request for datalayer')
      );

      await createNotificationController(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply
      );

      expect(mockNotificationsServiceCreateNotification).toHaveBeenCalledWith(
        '550e8400-e29b-41d4-a716-446655440000',
        TEST_API_KEY,
        { test: 'payload' },
        expect.any(Date)
      );
      expect(mockStatus).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockSend).toHaveBeenCalledWith({
        error: 'Error saving notification',
        details: 'Data layer not found for the provided dataLayerId and API key',
      });
    });

    it('should return HTTP 500 and error message on failed notification creation', async () => {
      const errorMessage = 'Database connection error';
      mockNotificationsServiceCreateNotification.mockRejectedValue(
        new Error(errorMessage)
      );

      await createNotificationController(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply
      );

      expect(mockNotificationsServiceCreateNotification).toHaveBeenCalledWith(
        '550e8400-e29b-41d4-a716-446655440000',
        TEST_API_KEY,
        { test: 'payload' },
        expect.any(Date)
      );
      expect(mockCode).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockSend).toHaveBeenCalledWith({
        error: 'Error saving notification',
      });
    });
  });
});
