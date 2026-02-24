// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, it } from 'vitest';
import { serializeErrorForLogging } from '../../../src/utils/errorUtils';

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
});
