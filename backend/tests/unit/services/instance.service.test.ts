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
  createInstanceWithDocumentService,
  getInstanceByIdService,
  getInstancesByReportIdService,
} from '../../../src/services/instance.service';
import { sequelize } from '../../../src/config/db';
import * as documentService from '../../../src/services/document.service';

vi.mock('../../../src/models/instance.model', () => ({
  Instance: {
    create: vi.fn(),
    findByPk: vi.fn(),
    findAll: vi.fn(),
  },
}));

vi.mock('../../../src/services/document.service');

vi.mock('../../../src/config/db', () => ({
  sequelize: {
    transaction: vi.fn(),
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

    it('should throw error when report_id is empty', async () => {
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

    it('should throw error when Instance.create fails', async () => {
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

  describe('createInstanceWithDocumentService', () => {
    const mockPdfBuffer = Buffer.from('PDF content');

    it('should create instance with document successfully', async () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
      };

      vi.mocked(sequelize.transaction).mockResolvedValue(mockTransaction);
      vi.mocked(Instance.create).mockResolvedValue(mockInstance as any);
      vi.mocked(documentService.createDocumentService).mockResolvedValue({
        id: mockDocumentId,
        created_at: mockCreatedAt,
        content: mockPdfBuffer,
        instance_id: mockInstanceId,
      } as any);

      const result = await createInstanceWithDocumentService(
        {
          report_id: mockReportId,
        },
        mockPdfBuffer
      );

      expect(sequelize.transaction).toHaveBeenCalled();
      expect(Instance.create).toHaveBeenCalled();
      expect(documentService.createDocumentService).toHaveBeenCalledWith(
        mockPdfBuffer,
        mockInstanceId,
        mockTransaction
      );
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(mockTransaction.rollback).not.toHaveBeenCalled();
      expect(result).toEqual(mockInstance);
    });

    it('should rollback transaction if instance creation fails', async () => {
      const dbError = new Error('Instance creation failed');
      vi.mocked(sequelize.transaction).mockResolvedValue(mockTransaction);
      vi.mocked(Instance.create).mockRejectedValue(dbError);

      await expect(
        createInstanceWithDocumentService(
          {
            report_id: mockReportId,
          },
          mockPdfBuffer
        )
      ).rejects.toThrow('Instance creation failed');

      expect(mockTransaction.rollback).toHaveBeenCalled();
      expect(mockTransaction.commit).not.toHaveBeenCalled();
    });

    it('should rollback transaction if document creation fails', async () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
      };

      const docError = new Error('Document creation failed');
      vi.mocked(sequelize.transaction).mockResolvedValue(mockTransaction);
      vi.mocked(Instance.create).mockResolvedValue(mockInstance as any);
      vi.mocked(documentService.createDocumentService).mockRejectedValue(
        docError
      );

      await expect(
        createInstanceWithDocumentService(
          {
            report_id: mockReportId,
          },
          mockPdfBuffer
        )
      ).rejects.toThrow('Document creation failed');

      expect(mockTransaction.rollback).toHaveBeenCalled();
      expect(mockTransaction.commit).not.toHaveBeenCalled();
    });

    it('should rollback transaction when report_id is empty', async () => {
      vi.mocked(sequelize.transaction).mockResolvedValue(mockTransaction);
      vi.mocked(Instance.create).mockRejectedValue(
        new Error('report_id is required')
      );

      await expect(
        createInstanceWithDocumentService(
          {
            report_id: '',
          },
          mockPdfBuffer
        )
      ).rejects.toThrow('report_id is required');

      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should reject if content is empty', async () => {
      const emptyBuffer = Buffer.from('');
      vi.mocked(sequelize.transaction).mockResolvedValue(mockTransaction);
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
      };
      vi.mocked(Instance.create).mockResolvedValue(mockInstance as any);
      vi.mocked(documentService.createDocumentService).mockRejectedValue(
        new Error('Document content cannot be empty')
      );

      await expect(
        createInstanceWithDocumentService(
          {
            report_id: mockReportId,
          },
          emptyBuffer
        )
      ).rejects.toThrow('Document content cannot be empty');

      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should reject if content is null', async () => {
      vi.mocked(sequelize.transaction).mockResolvedValue(mockTransaction);
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
      };
      vi.mocked(Instance.create).mockResolvedValue(mockInstance as any);
      vi.mocked(documentService.createDocumentService).mockRejectedValue(
        new Error('Document content cannot be empty')
      );

      await expect(
        createInstanceWithDocumentService(
          {
            report_id: mockReportId,
          },
          null as any
        )
      ).rejects.toThrow('Document content cannot be empty');

      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should reject if transaction creation fails', async () => {
      const transactionError = new Error('Transaction creation failed');
      vi.mocked(sequelize.transaction).mockRejectedValue(transactionError);

      await expect(
        createInstanceWithDocumentService(
          {
            report_id: mockReportId,
          },
          mockPdfBuffer
        )
      ).rejects.toThrow('Transaction creation failed');
    });

    it('should handle concurrent document and instance validations', async () => {
      const validationError = new Error('Validation failed');
      vi.mocked(sequelize.transaction).mockResolvedValue(mockTransaction);
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
      };
      vi.mocked(Instance.create).mockResolvedValue(mockInstance as any);
      vi.mocked(documentService.createDocumentService).mockRejectedValue(
        validationError
      );

      await expect(
        createInstanceWithDocumentService(
          {
            report_id: mockReportId,
          },
          mockPdfBuffer
        )
      ).rejects.toThrow('Validation failed');

      expect(mockTransaction.rollback).toHaveBeenCalled();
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

    it('should throw error when Instance.findByPk fails', async () => {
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

    it('should throw error when Instance.findAll fails', async () => {
      const dbError = new Error('Query timeout');
      vi.mocked(Instance.findAll).mockRejectedValue(dbError);

      await expect(
        getInstancesByReportIdService(mockReportId, true)
      ).rejects.toThrow('Query timeout');
    });
  });
});
