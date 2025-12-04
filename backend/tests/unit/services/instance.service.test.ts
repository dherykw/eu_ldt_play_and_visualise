// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Instance } from '../../../src/models/instance.model';
import {
  createInstanceService,
  getInstanceByIdService,
  getInstancesByReportIdService,
} from '../../../src/services/instance.service';

vi.mock('../../../src/models/instance.model', () => ({
  Instance: {
    create: vi.fn(),
    findByPk: vi.fn(),
    findAll: vi.fn(),
  },
}));

describe('InstanceService', () => {
  let mockTransaction: any;
  const mockInstanceId = '123e4567-e89b-12d3-a456-426614674020';
  const mockReportId = '223e4567-e89b-12d3-a456-426614674020';
  const mockDocumentId = '323e4567-e89b-12d3-a456-426614674020';
  const mockCreatedAt = new Date('2025-12-03');

  beforeEach(() => {
    vi.clearAllMocks();
    mockTransaction = {
      commit: vi.fn().mockResolvedValue(undefined),
      rollback: vi.fn().mockResolvedValue(undefined),
    };
  });

  describe('createInstanceService', () => {
    it('should create instance correctly with transaction', async () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
      };

      vi.mocked(Instance.create).mockResolvedValue(mockInstance as any);

      const result = await createInstanceService(
        {
          report_id: mockReportId,
        },
        mockTransaction
      );

      expect(Instance.create).toHaveBeenCalledWith(
        {
          report_id: mockReportId,
        },
        {
          transaction: mockTransaction,
        }
      );
      expect(result).toEqual(mockInstance);
    });

    it('should reject missing report_id', async () => {
      await expect(
        createInstanceService(
          {
            report_id: '',
          },
          mockTransaction
        )
      ).rejects.toThrow('report_id is required');

      expect(Instance.create).not.toHaveBeenCalled();
    });

    it('should handle database error on create', async () => {
      const dbError = new Error('Database error');
      vi.mocked(Instance.create).mockRejectedValue(dbError);

      await expect(
        createInstanceService(
          {
            report_id: mockReportId,
          },
          mockTransaction
        )
      ).rejects.toThrow('Database error');

      expect(Instance.create).toHaveBeenCalled();
    });
  });

  describe('getInstanceByIdService', () => {
    it('should return instance with associations', async () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: { id: mockReportId, name: 'Test Report' },
        document: { id: mockDocumentId, created_at: mockCreatedAt },
      };

      vi.mocked(Instance.findByPk).mockResolvedValue(mockInstance as any);

      const result = await getInstanceByIdService(mockInstanceId);

      expect(Instance.findByPk).toHaveBeenCalledWith(mockInstanceId, {
        include: [
          { association: 'report', attributes: ['name'] },
          { association: 'document', attributes: ['content'] },
        ],
      });
      expect(result).toEqual(mockInstance);
    });

    it('should return null if instance does not exist', async () => {
      vi.mocked(Instance.findByPk).mockResolvedValue(null);

      const result = await getInstanceByIdService(mockInstanceId);

      expect(Instance.findByPk).toHaveBeenCalledWith(mockInstanceId, {
        include: [
          { association: 'report', attributes: ['name'] },
          { association: 'document', attributes: ['content'] },
        ],
      });
      expect(result).toBeNull();
    });

    it('should handle database error', async () => {
      const dbError = new Error('Database connection failed');
      vi.mocked(Instance.findByPk).mockRejectedValue(dbError);

      await expect(getInstanceByIdService(mockInstanceId)).rejects.toThrow(
        'Database connection failed'
      );
    });
  });

  describe('getInstancesByReportIdService', () => {
    it('should return ordered instances with document content when includeDocument is true', async () => {
      const mockInstances = [
        {
          id: mockInstanceId,
          created_at: mockCreatedAt,
          report_id: mockReportId,
          document: {
            content: 'Document content',
          },
        },
      ];

      vi.mocked(Instance.findAll).mockResolvedValue(mockInstances as any);

      const result = await getInstancesByReportIdService(mockReportId, true);

      expect(Instance.findAll).toHaveBeenCalledWith({
        where: { report_id: mockReportId },
        include: [
          {
            association: 'document',
            attributes: ['content'],
          },
        ],
        order: [['created_at', 'DESC']],
      });
      expect(result).toEqual(mockInstances);
    });

    it('should return instances without document when includeDocument is false', async () => {
      const mockInstances = [
        {
          id: mockInstanceId,
          created_at: mockCreatedAt,
          report_id: mockReportId,
        },
      ];

      vi.mocked(Instance.findAll).mockResolvedValue(mockInstances as any);

      const result = await getInstancesByReportIdService(mockReportId, false);

      expect(Instance.findAll).toHaveBeenCalledWith({
        where: { report_id: mockReportId },
        include: [],
        order: [['created_at', 'DESC']],
      });
      expect(result).toEqual(mockInstances);
    });

    it('should handle database error', async () => {
      const dbError = new Error('Query timeout');
      vi.mocked(Instance.findAll).mockRejectedValue(dbError);

      await expect(
        getInstancesByReportIdService(mockReportId, true)
      ).rejects.toThrow('Query timeout');
    });
  });
});
