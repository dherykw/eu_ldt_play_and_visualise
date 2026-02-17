// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it } from 'vitest';
import {
  createErrorDetails,
  isDbConnectionError,
  fastifyConsoleLogFormat,
} from '../../../src/utils/error-handler';
import { AggregateError, NetError } from '../../../src/types/log-err.types';

describe('error-handler', () => {
  describe('isDbConnectionError (indirectly via createErrorDetails or helper)', () => {
    it('should return true for an Error with code: ECONNREFUSED', () => {
      const err = new Error('Connection refused') as AggregateError;
      err.code = 'ECONNREFUSED';
      expect(isDbConnectionError(err)).toBe(true);
    });

    it('should return true for an Error with message containing "connect ECONNREFUSED"', () => {
      const err = new Error('Error: connect ECONNREFUSED 127.0.0.1:5432');
      expect(isDbConnectionError(err)).toBe(true);
    });

    it('should return false for a generic Error', () => {
      const err = new Error('Something went wrong');
      expect(isDbConnectionError(err)).toBe(false);
    });

    it('should return false for a non-error object or string', () => {
      expect(isDbConnectionError('just a string')).toBe(false);
      expect(isDbConnectionError({ status: 500 })).toBe(false);
    });
  });

  describe('createErrorDetails', () => {
    it('should return correct details for a database connection error', () => {
      const dbError = new Error('DB connection failed') as AggregateError;
      dbError.code = 'ECONNREFUSED';
      dbError.stack = 'at some.file:1:1';

      const result = createErrorDetails(dbError);

      expect(result.message).toBe('Unable to connect to the database');
      expect(result.error.message).toBe('DB connection failed');
      expect(result.error.stack).toBe('at some.file:1:1');
      expect(result.error.code).toBe('ECONNREFUSED');
      expect(result.error.aggregateErrors).toBeUndefined();
    });

    it('should return correct details for a generic Error', () => {
      const genericError = new Error('Generic error message');
      genericError.stack = 'at another.file:2:2';

      const result = createErrorDetails(genericError);

      expect(result.message).toBe('Failed to start the application');
      expect(result.error.message).toBe('Generic error message');
      expect(result.error.stack).toBe('at another.file:2:2');
      expect(result.error.code).toBeUndefined();
      expect(result.error.aggregateErrors).toBeUndefined();
    });

    it('should return correct details for an AggregateError', () => {
      const subError1: NetError = {
        message: 'Sub-error 1',
        code: 'SUB_CODE_1',
        address: '127.0.0.1',
        port: 1234,
        name: 'NetError', // Add name property to conform to Error interface
      };

      const subError2: NetError = {
        message: 'Sub-error 2',
        code: 'SUB_CODE_2',
        name: 'NetError', // Add name property
      };

      const aggregateError = new Error(
        'Main aggregate error'
      ) as AggregateError;
      aggregateError.stack = 'at aggregate.file:3:3';
      aggregateError.errors = [subError1, subError2];
      aggregateError.stack = 'at aggregate.file:3:3';

      const result = createErrorDetails(aggregateError);

      expect(result.message).toBe('Failed to start the application');
      expect(result.error.message).toBe('Main aggregate error');
      expect(result.error.stack).toBe('at aggregate.file:3:3');
      expect(result.error.code).toBeUndefined(); // AggregateError itself might not have a direct code
      expect(result.error.aggregateErrors).toEqual([
        {
          message: 'Sub-error 1',
          code: 'SUB_CODE_1',
          address: '127.0.0.1',
          port: 1234,
        },
        {
          message: 'Sub-error 2',
          code: 'SUB_CODE_2',
          address: undefined,
          port: undefined,
        },
      ]);
    });

    it('should return correct details for a plain string error', () => {
      const stringError = 'A simple error string';
      const result = createErrorDetails(stringError);

      expect(result.message).toBe('Failed to start the application');
      expect(result.error.message).toBe('A simple error string');
      expect(result.error.stack).toBeUndefined();
      expect(result.error.code).toBeUndefined();
      expect(result.error.aggregateErrors).toBeUndefined();
    });

    it('should return correct details for a non-Error object', () => {
      const objectError = { status: 404, detail: 'Not Found' };
      const result = createErrorDetails(objectError);

      expect(result.message).toBe('Failed to start the application');
      expect(result.error.message).toBe(String(objectError)); // String representation of the object
      expect(result.error.stack).toBeUndefined();
      expect(result.error.code).toBeUndefined();
      expect(result.error.aggregateErrors).toBeUndefined();
    });
  });

  describe('fastifyConsoleLogFormat', () => {
    it('should remove stack trace from error objects', () => {
      const logObject = {
        level: 30,
        time: 1234567890,
        err: {
          message: 'Something went wrong',
          stack:
            'Error: Something went wrong\n    at Object.<anonymous> (/app/index.js:10:15)',
          statusCode: 500,
        },
      };

      const result = fastifyConsoleLogFormat(logObject);

      expect(result.err).toBeDefined();
      expect(result.err.message).toBe('Something went wrong');
      expect(result.err.statusCode).toBe(500);
      expect(result.err.stack).toBeUndefined();
    });

    it('should format validation errors into readable strings', () => {
      const logObject = {
        level: 40,
        time: 1234567890,
        err: {
          message: 'Validation failed',
          stack: 'Error: Validation failed\n    at validate.js:20:10',
          validation: [
            { instancePath: '/email', message: 'must be a valid email' },
            { instancePath: '/age', message: 'must be greater than 0' },
            { instancePath: '', message: 'must have required property name' },
          ],
        },
      };

      const result = fastifyConsoleLogFormat(logObject);

      expect(result.err).toBeDefined();
      expect(result.err.validation).toEqual([
        '/email: must be a valid email',
        '/age: must be greater than 0',
        'must have required property name',
      ]);
      expect(result.err.stack).toBeUndefined();
    });

    it('should return unchanged object when there is no error', () => {
      const logObject = {
        level: 30,
        time: 1234567890,
        msg: 'Request completed',
        reqId: 'req-123',
        statusCode: 200,
      };

      const result = fastifyConsoleLogFormat(logObject);

      expect(result).toEqual(logObject);
    });
  });
});
