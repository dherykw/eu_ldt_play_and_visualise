// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Cookie } from '../../../src/models/cookie.model';
import { findCookiesService } from '../../../src/services/cookies.service';

vi.mock('../../../src/models/cookie.model', () => ({
  Cookie: {
    findAll: vi.fn(),
  },
}));

describe('CookiesService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('findCookiesService', () => {
    it('should return a list of cookies when successful', async () => {
      const mockCookies = [
        { id: '1', name: 'Chocolate Chip', content: 'Sweet cookie' },
        { id: '2', name: 'Oatmeal', content: 'Healthy cookie' },
      ];
      vi.mocked(Cookie.findAll).mockResolvedValue(mockCookies as any);

      const result = await findCookiesService();

      expect(Cookie.findAll).toHaveBeenCalledWith();
      expect(result).toEqual(mockCookies);
    });

    it('should throw an error when findAll fails with a database error', async () => {
      const dbError = new Error('Database connection failed');
      vi.mocked(Cookie.findAll).mockRejectedValue(dbError);

      await expect(findCookiesService()).rejects.toThrow(
        'Error retrieving cookies: Error: Database connection failed'
      );

      expect(Cookie.findAll).toHaveBeenCalledWith();
    });

    it('should throw an error when findAll fails with a timeout error', async () => {
      const timeoutError = new Error('Query timeout');
      vi.mocked(Cookie.findAll).mockRejectedValue(timeoutError);

      await expect(findCookiesService()).rejects.toThrow(
        'Error retrieving cookies: Error: Query timeout'
      );

      expect(Cookie.findAll).toHaveBeenCalledWith();
    });

    it('should throw an error when findAll fails with a Sequelize error', async () => {
      const sequelizeError = new Error(
        'SequelizeConnectionError: Unable to connect'
      );
      vi.mocked(Cookie.findAll).mockRejectedValue(sequelizeError);

      await expect(findCookiesService()).rejects.toThrow(
        'Error retrieving cookies: Error: SequelizeConnectionError: Unable to connect'
      );

      expect(Cookie.findAll).toHaveBeenCalledWith();
    });

    it('should throw an error when findAll fails with a non-Error object', async () => {
      const nonErrorObject = 'String error message';
      vi.mocked(Cookie.findAll).mockRejectedValue(nonErrorObject);

      await expect(findCookiesService()).rejects.toThrow(
        'Error retrieving cookies: String error message'
      );

      expect(Cookie.findAll).toHaveBeenCalledWith();
    });

    it('should throw an error when findAll fails with null', async () => {
      vi.mocked(Cookie.findAll).mockRejectedValue(null);

      await expect(findCookiesService()).rejects.toThrow(
        'Error retrieving cookies: null'
      );

      expect(Cookie.findAll).toHaveBeenCalledWith();
    });

    it('should throw an error when findAll fails with undefined', async () => {
      vi.mocked(Cookie.findAll).mockRejectedValue(undefined);

      await expect(findCookiesService()).rejects.toThrow(
        'Error retrieving cookies: undefined'
      );

      expect(Cookie.findAll).toHaveBeenCalledWith();
    });
  });
});
