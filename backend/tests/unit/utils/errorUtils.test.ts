// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  handleControllerError,
  serializeErrorForLogging,
} from '../../../src/utils/errorUtils';

describe('errorUtils', () => {
  describe('serializeErrorForLogging', () => {
    let mockRequest: Partial<FastifyRequest>;

    beforeEach(() => {
      mockRequest = {
        raw: {
          context: {},
        } as any,
      };
    });

    it('should serialize an Error instance and assign it to req.raw.context.errorMessage', () => {
      const testError = new Error('Test error message');
      testError.stack = 'at test.ts:1:1';

      serializeErrorForLogging(mockRequest as FastifyRequest, testError);

      const errorMessage = JSON.parse(
        (mockRequest.raw as any).context.errorMessage
      );
      expect(errorMessage.name).toBe('Error');
      expect(errorMessage.message).toBe('Test error message');
      expect(errorMessage.stack).toBe('at test.ts:1:1');
    });

    it('should serialize a custom Error class instance', () => {
      class CustomError extends Error {
        constructor(message: string) {
          super(message);
          this.name = 'CustomError';
        }
      }

      const testError = new CustomError('Custom error message');
      testError.stack = 'at custom.ts:2:2';

      serializeErrorForLogging(mockRequest as FastifyRequest, testError);

      const errorMessage = JSON.parse(
        (mockRequest.raw as any).context.errorMessage
      );
      expect(errorMessage.name).toBe('CustomError');
      expect(errorMessage.message).toBe('Custom error message');
      expect(errorMessage.stack).toBe('at custom.ts:2:2');
    });

    it('should not modify context when error is not an Error instance', () => {
      const notAnError = 'This is a string';

      serializeErrorForLogging(mockRequest as FastifyRequest, notAnError);

      expect((mockRequest.raw as any).context.errorMessage).toBeUndefined();
    });

    it('should not modify context when error is an object but not an Error instance', () => {
      const notAnError = { message: 'Not an error object' };

      serializeErrorForLogging(mockRequest as FastifyRequest, notAnError);

      expect((mockRequest.raw as any).context.errorMessage).toBeUndefined();
    });

    it('should handle Error with undefined stack property', () => {
      const testError = new Error('Error without stack');
      testError.stack = undefined;

      serializeErrorForLogging(mockRequest as FastifyRequest, testError);

      const errorMessage = JSON.parse(
        (mockRequest.raw as any).context.errorMessage
      );
      expect(errorMessage.name).toBe('Error');
      expect(errorMessage.message).toBe('Error without stack');
      expect(errorMessage.stack).toBeUndefined();
    });

    it('should handle null value', () => {
      serializeErrorForLogging(mockRequest as FastifyRequest, null);

      expect((mockRequest.raw as any).context.errorMessage).toBeUndefined();
    });

    it('should handle undefined value', () => {
      serializeErrorForLogging(mockRequest as FastifyRequest, undefined);

      expect((mockRequest.raw as any).context.errorMessage).toBeUndefined();
    });
  });

  describe('handleControllerError', () => {
    let mockRequest: Partial<FastifyRequest>;
    let mockReply: Partial<FastifyReply>;
    let sendSpy: ReturnType<typeof vi.fn>;
    let statusSpy: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      mockRequest = {
        raw: {
          context: {},
        } as any,
      };
      sendSpy = vi.fn();
      statusSpy = vi.fn().mockReturnValue({ send: sendSpy });
      mockReply = {
        status: statusSpy,
      } as any;
    });

    it('should return 409 when error message includes "already exists"', () => {
      const error = new Error('Map already exists');

      handleControllerError(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply,
        error,
        'creating map',
        'map'
      );

      expect(statusSpy).toHaveBeenCalledWith(409);
      expect(sendSpy).toHaveBeenCalledWith({
        error: 'Error creating map',
        details: 'A map with this name already exists',
      });
      expect((mockRequest.raw as any).context.errorMessage).toContain(
        'already exists'
      );
    });

    it('should return 403 when error message includes "Forbidden access"', () => {
      const error = new Error('Forbidden access to private map');

      handleControllerError(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply,
        error,
        'updating map',
        'map'
      );

      expect(statusSpy).toHaveBeenCalledWith(403);
      expect(sendSpy).toHaveBeenCalledWith({
        error: 'Error updating map',
        details: 'You do not have permission to access this map',
      });
    });

    it('should return 400 when error message includes "not found"', () => {
      const error = new Error('Map not found');

      handleControllerError(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply,
        error,
        'fetching map',
        'map'
      );

      expect(statusSpy).toHaveBeenCalledWith(400);
      expect(sendSpy).toHaveBeenCalledWith({
        error: 'Error fetching map',
        details: 'The requested resource was not found',
      });
    });

    it('should return 500 and serialize error when no mapping matches', () => {
      const error = new Error('Unexpected database timeout');

      handleControllerError(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply,
        error,
        'creating map',
        'map'
      );

      expect(statusSpy).toHaveBeenCalledWith(500);
      expect(sendSpy).toHaveBeenCalledWith({
        error: 'Error creating map',
      });
      const logged = JSON.parse(
        (mockRequest.raw as any).context.errorMessage
      );
      expect(logged.message).toBe('Unexpected database timeout');
    });

    it('should use "resource" as default when resource parameter is not provided', () => {
      const error = new Error('already exists');

      handleControllerError(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply,
        error,
        'creating item'
      );

      expect(sendSpy).toHaveBeenCalledWith({
        error: 'Error creating item',
        details: 'A resource with this name already exists',
      });
    });

    it('should handle non-Error values', () => {
      handleControllerError(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply,
        'string error not found',
        'deleting map',
        'map'
      );

      expect(statusSpy).toHaveBeenCalledWith(400);
      expect(sendSpy).toHaveBeenCalledWith({
        error: 'Error deleting map',
        details: 'The requested resource was not found',
      });
    });

    it('should handle null error and fallback to 500', () => {
      handleControllerError(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply,
        null,
        'fetching maps',
        'map'
      );

      expect(statusSpy).toHaveBeenCalledWith(500);
      expect(sendSpy).toHaveBeenCalledWith({
        error: 'Error fetching maps',
      });
    });

    it('should match the first mapping when error contains multiple keywords', () => {
      const error = new Error('Resource already exists and not found');

      handleControllerError(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply,
        error,
        'creating map',
        'map'
      );

      expect(statusSpy).toHaveBeenCalledWith(409);
      expect(sendSpy).toHaveBeenCalledWith({
        error: 'Error creating map',
        details: 'A map with this name already exists',
      });
    });
  });
});
