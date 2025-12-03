// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Document } from '../../../src/models/document.model';
import {
  createDocumentService,
  getDocumentByIdService,
} from '../../../src/services/document.service';

vi.mock('../../../src/models/document.model', () => ({
  Document: {
    create: vi.fn(),
    findByPk: vi.fn(),
  },
}));

describe('DocumentService', () => {
  let mockTransaction: any;
  const mockDocumentId = '123e4567-e89b-12d3-a456-426614674020';
  const mockInstanceId = '223e4567-e89b-12d3-a456-426614674020';
  const mockPdfBuffer = Buffer.from('PDF content');
  const mockCreatedAt = new Date('2025-12-03');

  beforeEach(() => {
    vi.clearAllMocks();
    mockTransaction = {
      commit: vi.fn().mockResolvedValue(undefined),
      rollback: vi.fn().mockResolvedValue(undefined),
    };
  });

  describe('createDocumentService', () => {
    it('should create document correctly with transaction', async () => {
      const mockDocument = {
        id: mockDocumentId,
        created_at: mockCreatedAt,
        content: mockPdfBuffer,
        instance_id: mockInstanceId,
      };

      vi.mocked(Document.create).mockResolvedValue(mockDocument as any);

      const result = await createDocumentService(
        mockPdfBuffer,
        mockInstanceId,
        mockTransaction
      );

      expect(Document.create).toHaveBeenCalledWith(
        {
          content: mockPdfBuffer,
          instance_id: mockInstanceId,
        },
        {
          transaction: mockTransaction,
        }
      );
      expect(result).toEqual(mockDocument);
    });

    it('should reject empty buffer', async () => {
      const emptyBuffer = Buffer.from('');

      await expect(
        createDocumentService(emptyBuffer, mockInstanceId, mockTransaction)
      ).rejects.toThrow('Document content cannot be empty');

      expect(Document.create).not.toHaveBeenCalled();
    });

    it('should reject null content', async () => {
      await expect(
        createDocumentService(null as any, mockInstanceId, mockTransaction)
      ).rejects.toThrow('Document content cannot be empty');

      expect(Document.create).not.toHaveBeenCalled();
    });

    it('should reject undefined content', async () => {
      await expect(
        createDocumentService(undefined as any, mockInstanceId, mockTransaction)
      ).rejects.toThrow('Document content cannot be empty');

      expect(Document.create).not.toHaveBeenCalled();
    });

    it('should reject missing instance_id', async () => {
      await expect(
        createDocumentService(mockPdfBuffer, '', mockTransaction)
      ).rejects.toThrow('instance_id is required');

      expect(Document.create).not.toHaveBeenCalled();
    });

    it('should handle database error on create', async () => {
      const dbError = new Error('Database error');
      vi.mocked(Document.create).mockRejectedValue(dbError);

      await expect(
        createDocumentService(mockPdfBuffer, mockInstanceId, mockTransaction)
      ).rejects.toThrow('Database error');

      expect(Document.create).toHaveBeenCalledWith(
        {
          content: mockPdfBuffer,
          instance_id: mockInstanceId,
        },
        {
          transaction: mockTransaction,
        }
      );
    });
  });

  describe('getDocumentByIdService', () => {
    it('should return existing document', async () => {
      const mockDocument = {
        id: mockDocumentId,
        created_at: mockCreatedAt,
        content: mockPdfBuffer,
      };

      vi.mocked(Document.findByPk).mockResolvedValue(mockDocument as any);

      const result = await getDocumentByIdService(mockDocumentId);

      expect(Document.findByPk).toHaveBeenCalledWith(mockDocumentId);
      expect(result).toEqual(mockDocument);
    });

    it('should return null if document does not exist', async () => {
      vi.mocked(Document.findByPk).mockResolvedValue(null);

      const result = await getDocumentByIdService(mockDocumentId);

      expect(Document.findByPk).toHaveBeenCalledWith(mockDocumentId);
      expect(result).toBeNull();
    });

    it('should handle database error', async () => {
      const dbError = new Error('Database connection failed');
      vi.mocked(Document.findByPk).mockRejectedValue(dbError);

      await expect(getDocumentByIdService(mockDocumentId)).rejects.toThrow(
        'Database connection failed'
      );

      expect(Document.findByPk).toHaveBeenCalledWith(mockDocumentId);
    });
  });
});
