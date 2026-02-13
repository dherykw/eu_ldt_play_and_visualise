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
  let createNotificationController: typeof import('../../../src/controllers/notifications.controller.js').createNotification;

  beforeEach(async () => {
    mockSend = vi.fn();
    mockCode = vi
      .fn()
      .mockReturnValue({ send: mockSend }) as unknown as FastifyReply['code'];
    mockReply = {
      code: mockCode,
    };
    mockRequest = {
      log: {
        warn: vi.fn(),
        error: vi.fn(),
      } as any,
      params: {
        DATALAYER_ID: 'testDatalayerId',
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
        'testDatalayerId',
        TEST_API_KEY,
        { test: 'payload' },
        expect.any(Date)
      );
      expect(mockCode).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(mockSend).toHaveBeenCalledWith({
        message: 'Notification received',
      });
    });

    it('should return HTTP 400 and error message on failed notification creation', async () => {
      const errorMessage = 'Error saving notification';
      mockNotificationsServiceCreateNotification.mockRejectedValue(
        new Error(errorMessage)
      );

      await createNotificationController(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply
      );

      expect(mockNotificationsServiceCreateNotification).toHaveBeenCalledWith(
        'testDatalayerId',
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
