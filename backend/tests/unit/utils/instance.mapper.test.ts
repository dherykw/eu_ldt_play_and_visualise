// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it } from 'vitest';
import { toReportInstance } from '../../../src/utils/instance.mapper.js';
import { MapScope } from '../../../src/types/map.types.js';

describe('instance.mapper', () => {
  const mockInstanceId = '123e4567-e89b-12d3-a456-426614674020';
  const mockReportId = '223e4567-e89b-12d3-a456-426614674020';
  const mockDocumentId = '323e4567-e89b-12d3-a456-426614674020';
  const mockUserId = '423e4567-e89b-12d3-a456-426614674020';
  const mockMapId = '523e4567-e89b-12d3-a456-426614674020';
  const mockCreatedAt = new Date('2025-12-03');

  describe('toReportInstance', () => {
    it('should map minimal instance data correctly (without report and document)', () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
      };

      const result = toReportInstance(mockInstance);

      expect(result).toEqual({
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
      });
    });

    it('should map instance with report data correctly', () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Test Report',
          owner_id: mockUserId,
          scope: MapScope.PUBLIC,
          map_id: mockMapId,
        },
      };

      const result = toReportInstance(mockInstance);

      expect(result).toEqual({
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Test Report',
          owner_id: mockUserId,
          scope: MapScope.PUBLIC,
          map_id: mockMapId,
        },
      });
    });

    it('should map instance with document data correctly', () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        document: {
          id: mockDocumentId,
          content: Buffer.from('document content'),
          created_at: mockCreatedAt,
        },
      };

      const result = toReportInstance(mockInstance);

      expect(result).toEqual({
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        document: {
          id: mockDocumentId,
          created_at: mockCreatedAt,
          content: Buffer.from('document content'),
        },
      });
    });

    it('should map instance with both report and document data correctly', () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Test Report',
          owner_id: mockUserId,
          scope: MapScope.PRIVATE,
          map_id: mockMapId,
        },
        document: {
          id: mockDocumentId,
          content: Buffer.from('document content'),
          created_at: mockCreatedAt,
        },
      };

      const result = toReportInstance(mockInstance);

      expect(result).toEqual({
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Test Report',
          owner_id: mockUserId,
          scope: MapScope.PRIVATE,
          map_id: mockMapId,
        },
        document: {
          id: mockDocumentId,
          created_at: mockCreatedAt,
          content: Buffer.from('document content'),
        },
      });
    });

    it('should preserve all fields exactly as they come from the database', () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Test Report',
          owner_id: mockUserId,
          scope: MapScope.RESTRICTED,
          map_id: mockMapId,
          restricted_read: ['test_restricted_read'],
          restricted_write: ['test_restricted_write'],
        },
      };

      const result = toReportInstance(mockInstance);

      expect(result.report?.owner_id).toBe(mockUserId);
      expect(result.report?.map_id).toBe(mockMapId);
      expect(result.report?.restricted_read).toEqual(['test_restricted_read']);
      expect(result.report?.restricted_write).toEqual(['test_restricted_write']);
      expect(result.id).toBe(mockInstanceId);
      expect(result.created_at).toBe(mockCreatedAt);
      expect(result.report_id).toBe(mockReportId);
    });
  });
});
