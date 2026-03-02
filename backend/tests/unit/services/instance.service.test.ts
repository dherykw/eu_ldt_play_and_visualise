// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Op } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sequelize } from '../../../src/config/db';
import { Instance } from '../../../src/models/instance.model';
import * as documentService from '../../../src/services/document.service';
import {
  createInstanceService,
  createInstanceWithDocumentService,
  getInstanceByIdService,
  listInstancesService,
} from '../../../src/services/instance.service';

vi.mock('../../../src/models/instance.model', () => ({
  Instance: {
    create: vi.fn(),
    findByPk: vi.fn(),
    findAll: vi.fn(),
    findAndCountAll: vi.fn(),
    getAttributes: vi.fn(() => ({
      id: {
        type: { constructor: { name: 'UUID' } },
      },
      created_at: {
        type: { constructor: { name: 'DATE' } },
      },
      report_id: {
        type: { constructor: { name: 'UUID' } },
      },
    })),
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
  const mockUserId = '423e4567-e89b-12d3-a456-426614674020';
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
      const mockInstanceCreated = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
      };

      const mockInstanceFull = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Test Report',
          owner_id: mockUserId,
          scope: 'PUBLIC',
          map_id: '523e4567-e89b-12d3-a456-426614674020',
          map: {
            name: 'Test Map',
          },
        },
        document: {
          id: mockDocumentId,
          created_at: mockCreatedAt,
          content: mockPdfBuffer,
        },
      };

      vi.mocked(sequelize.transaction).mockResolvedValue(mockTransaction);
      vi.mocked(Instance.create).mockResolvedValue(mockInstanceCreated as any);
      vi.mocked(Instance.findByPk).mockResolvedValue(mockInstanceFull as any);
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
      expect(Instance.findByPk).toHaveBeenCalledWith(mockInstanceId, {
        include: [
          {
            association: 'report',
            attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
          },
          {
            association: 'document',
            attributes: ['id', 'content', 'created_at'],
          },
        ],
      });
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(mockTransaction.rollback).not.toHaveBeenCalled();
      expect(result).toEqual(mockInstanceFull);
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
  });

  describe('getInstanceByIdService', () => {
    it('should return one instance with associations', async () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Test Report',
          owner_id: mockUserId,
          scope: 'PUBLIC',
          map_id: '523e4567-e89b-12d3-a456-426614674020',
          map: {
            name: 'Test Map',
          },
        },
        document: {
          id: mockDocumentId,
          content: Buffer.from('Document content'),
          created_at: mockCreatedAt,
        },
      };

      vi.mocked(Instance.findByPk).mockResolvedValue(mockInstance as any);

      const result = await getInstanceByIdService(mockInstanceId, mockUserId);

      expect(Instance.findByPk).toHaveBeenCalledWith(mockInstanceId, {
        include: [
          {
            association: 'report',
            attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
          },
          {
            association: 'document',
            attributes: ['id', 'content', 'created_at'],
          },
        ],
      });
      expect(result).toEqual({
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Test Report',
          owner_id: mockUserId,
          scope: 'PUBLIC',
          map_id: '523e4567-e89b-12d3-a456-426614674020',
          map: {
            name: 'Test Map',
          },
        },
        document: {
          id: mockDocumentId,
          created_at: mockCreatedAt,
          content: Buffer.from('Document content'),
        },
      });
    });

    it('should return one instance without nested associations when not included', async () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
      };

      vi.mocked(Instance.findByPk).mockResolvedValue(mockInstance as any);

      const result = await getInstanceByIdService(mockInstanceId, mockUserId);

      expect(result).toEqual({
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
      });
    });

    it('should return null if instance does not exist', async () => {
      vi.mocked(Instance.findByPk).mockResolvedValue(null);

      const result = await getInstanceByIdService(mockInstanceId, mockUserId);

      expect(Instance.findByPk).toHaveBeenCalledWith(mockInstanceId, {
        include: [
          {
            association: 'report',
            attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
          },
          {
            association: 'document',
            attributes: ['id', 'content', 'created_at'],
          },
        ],
      });
      expect(result).toBeNull();
    });

    it('should throw error when Instance.findByPk fails', async () => {
      const dbError = new Error('Database connection failed');
      vi.mocked(Instance.findByPk).mockRejectedValue(dbError);

      await expect(
        getInstanceByIdService(mockInstanceId, mockUserId)
      ).rejects.toThrow('Database connection failed');
    });

    it('should allow access to PUBLIC scope for any user', async () => {
      const differentUserId = '999e4567-e89b-12d3-a456-426614674020';
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Public Report',
          owner_id: '888e4567-e89b-12d3-a456-426614674020',
          scope: 'PUBLIC',
          map_id: '523e4567-e89b-12d3-a456-426614674020',
          map: {
            name: 'Public Map',
          },
        },
      };

      vi.mocked(Instance.findByPk).mockResolvedValue(mockInstance as any);

      const result = await getInstanceByIdService(
        mockInstanceId,
        differentUserId
      );

      expect(result).toEqual({
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Public Report',
          owner_id: '888e4567-e89b-12d3-a456-426614674020',
          scope: 'PUBLIC',
          map_id: '523e4567-e89b-12d3-a456-426614674020',
          map: {
            name: 'Public Map',
          },
        },
      });
    });

    it('should deny access to PRIVATE scope for non-owner users', async () => {
      const ownerId = '888e4567-e89b-12d3-a456-426614674020';
      const differentUserId = '999e4567-e89b-12d3-a456-426614674020';
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Private Report',
          owner_id: ownerId,
          scope: 'PRIVATE',
          map_id: '623e4567-e89b-12d3-a456-426614674020',
        },
      };

      vi.mocked(Instance.findByPk).mockResolvedValue(mockInstance as any);

      await expect(
        getInstanceByIdService(mockInstanceId, differentUserId)
      ).rejects.toThrow('Access denied to this instance');
    });

    it('should allow access to PRIVATE scope for the owner user', async () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Private Report',
          owner_id: mockUserId,
          scope: 'PRIVATE',
          map_id: '723e4567-e89b-12d3-a456-426614674020',
          map: {
            name: 'Private Map',
          },
        },
      };

      vi.mocked(Instance.findByPk).mockResolvedValue(mockInstance as any);

      const result = await getInstanceByIdService(mockInstanceId, mockUserId);

      expect(result).toEqual({
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Private Report',
          owner_id: mockUserId,
          scope: 'PRIVATE',
          map_id: '723e4567-e89b-12d3-a456-426614674020',
          map: {
            name: 'Private Map',
          },
        },
      });
    });

    it('should allow access to RESTRICTED scope regardless of owner', async () => {
      const ownerId = '888e4567-e89b-12d3-a456-426614674020';
      const differentUserId = '999e4567-e89b-12d3-a456-426614674020';
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Restricted Report',
          owner_id: ownerId,
          scope: 'RESTRICTED',
          map_id: '823e4567-e89b-12d3-a456-426614674020',
          map: {
            name: 'Restricted Map',
          },
        },
      };

      vi.mocked(Instance.findByPk).mockResolvedValue(mockInstance as any);

      const result = await getInstanceByIdService(
        mockInstanceId,
        differentUserId
      );

      expect(result).toEqual({
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        report: {
          id: mockReportId,
          name: 'Restricted Report',
          owner_id: ownerId,
          scope: 'RESTRICTED',
          map_id: '823e4567-e89b-12d3-a456-426614674020',
          map: {
            name: 'Restricted Map',
          },
        },
      });
    });
  });

  describe('listInstancesService', () => {
    it('should return instances with PUBLIC scope for not owner', async () => {
      const mockInstances = [
        {
          id: mockInstanceId,
          created_at: mockCreatedAt,
          report_id: mockReportId,
          report: {
            id: mockReportId,
            name: 'Public Report',
            owner_id: '523e4567-e89b-12d3-a456-426614674020',
            scope: 'PUBLIC',
            map_id: '523e4567-e89b-12d3-a456-426614674020',
            map: {
              name: 'Public Map',
            },
          },
        },
      ];

      vi.mocked(Instance.findAll).mockResolvedValue(mockInstances as any);

      const result = await listInstancesService([], mockUserId);

      expect(Instance.findAll).toHaveBeenCalledWith({
        include: [
          {
            association: 'report',
            attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
            required: true,
            include: [
              {
                association: 'map',
                attributes: ['name'],
              },
            ],
          },
        ],
        order: [['created_at', 'DESC']],
        where: {
          [Op.or]: [
            { '$report.scope$': 'PUBLIC' },
            { '$report.scope$': 'RESTRICTED' },
            {
              [Op.and]: [
                { '$report.scope$': 'PRIVATE' },
                { '$report.owner_id$': mockUserId },
              ],
            },
          ],
        },
      });
      expect(result).toEqual([
        {
          id: mockInstanceId,
          created_at: mockCreatedAt,
          report_id: mockReportId,
          report: {
            id: mockReportId,
            name: 'Public Report',
            owner_id: mockInstances[0].report.owner_id,
            scope: 'PUBLIC',
            map_id: '523e4567-e89b-12d3-a456-426614674020',
            map: {
              name: 'Public Map',
            },
          },
        },
      ]);
    });

    it('should return instances with RESTRICTED scope for authenticated users', async () => {
      const restrictedUserId = '523e4567-e89b-12d3-a456-426614674020';
      const mockInstances = [
        {
          id: mockInstanceId,
          created_at: mockCreatedAt,
          report_id: mockReportId,
          report: {
            id: mockReportId,
            name: 'Restricted Report',
            owner_id: restrictedUserId,
            scope: 'RESTRICTED',
            map_id: '623e4567-e89b-12d3-a456-426614674020',
            map: {
              name: 'Restricted Map',
            },
          },
        },
      ];

      vi.mocked(Instance.findAll).mockResolvedValue(mockInstances as any);

      const result = await listInstancesService([], mockUserId);

      expect(Instance.findAll).toHaveBeenCalledWith({
        include: [
          {
            association: 'report',
            attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
            required: true,
            include: [
              {
                association: 'map',
                attributes: ['name'],
              },
            ],
          },
        ],
        order: [['created_at', 'DESC']],
        where: {
          [Op.or]: [
            { '$report.scope$': 'PUBLIC' },
            { '$report.scope$': 'RESTRICTED' },
            {
              [Op.and]: [
                { '$report.scope$': 'PRIVATE' },
                { '$report.owner_id$': mockUserId },
              ],
            },
          ],
        },
      });
      expect(result).toEqual([
        {
          id: mockInstanceId,
          created_at: mockCreatedAt,
          report_id: mockReportId,
          report: {
            id: mockReportId,
            name: 'Restricted Report',
            owner_id: restrictedUserId,
            scope: 'RESTRICTED',
            map_id: '623e4567-e89b-12d3-a456-426614674020',
            map: {
              name: 'Restricted Map',
            },
          },
        },
      ]);
    });

    it('should return instances with PRIVATE scope only to the owner', async () => {
      const mockInstances = [
        {
          id: mockInstanceId,
          created_at: mockCreatedAt,
          report_id: mockReportId,
          report: {
            id: mockReportId,
            name: 'Private Report',
            owner_id: mockUserId,
            scope: 'PRIVATE',
            map_id: '723e4567-e89b-12d3-a456-426614674020',
            map: {
              name: 'Private Map',
            },
          },
        },
      ];

      vi.mocked(Instance.findAll).mockResolvedValue(mockInstances as any);

      const result = await listInstancesService([], mockUserId);

      expect(Instance.findAll).toHaveBeenCalledWith({
        include: [
          {
            association: 'report',
            attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
            required: true,
            include: [
              {
                association: 'map',
                attributes: ['name'],
              },
            ],
          },
        ],
        order: [['created_at', 'DESC']],
        where: {
          [Op.or]: [
            { '$report.scope$': 'PUBLIC' },
            { '$report.scope$': 'RESTRICTED' },
            {
              [Op.and]: [
                { '$report.scope$': 'PRIVATE' },
                { '$report.owner_id$': mockUserId },
              ],
            },
          ],
        },
      });
      expect(result).toEqual([
        {
          id: mockInstanceId,
          created_at: mockCreatedAt,
          report_id: mockReportId,
          report: {
            id: mockReportId,
            name: 'Private Report',
            owner_id: mockUserId,
            scope: 'PRIVATE',
            map_id: '723e4567-e89b-12d3-a456-426614674020',
            map: {
              name: 'Private Map',
            },
          },
        },
      ]);
    });

    it('should apply dynamic filters to instance fields', async () => {
      const filters = [{ field: 'id', op: 'eq', value: mockInstanceId }];

      vi.mocked(Instance.findAll).mockResolvedValue([] as any);

      await listInstancesService(filters, mockUserId);

      expect(Instance.findAll).toHaveBeenCalled();
      const callArgs = vi.mocked(Instance.findAll).mock.calls[0];
      expect(callArgs).toBeDefined();
    });

    it('should apply filters to report nested fields', async () => {
      const filters = [{ field: 'report.name', op: 'lk', value: 'Report' }];

      vi.mocked(Instance.findAll).mockResolvedValue([] as any);

      await listInstancesService(filters, mockUserId);

      expect(Instance.findAll).toHaveBeenCalledWith({
        include: [
          {
            association: 'report',
            attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
            required: true,
            include: [
              {
                association: 'map',
                attributes: ['name'],
              },
            ],
          },
        ],
        order: [['created_at', 'DESC']],
        where: {
          [Op.and]: [
            { 'report.name': { [Op.iLike]: '%Report%' } },
            {
              [Op.or]: [
                { '$report.scope$': 'PUBLIC' },
                { '$report.scope$': 'RESTRICTED' },
                {
                  [Op.and]: [
                    { '$report.scope$': 'PRIVATE' },
                    { '$report.owner_id$': mockUserId },
                  ],
                },
              ],
            },
          ],
        },
      });
      const callArgs = vi.mocked(Instance.findAll).mock.calls[0];
      expect(callArgs).toBeDefined();
    });

    it('should combine permission filters with dynamic filters', async () => {
      const filters = [{ field: 'created_at', op: 'gte', value: '2024-01-01' }];

      vi.mocked(Instance.findAll).mockResolvedValue([] as any);

      await listInstancesService(filters, mockUserId);

      expect(Instance.findAll).toHaveBeenCalledWith({
        include: [
          {
            association: 'report',
            attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
            required: true,
            include: [
              {
                association: 'map',
                attributes: ['name'],
              },
            ],
          },
        ],
        order: [['created_at', 'DESC']],
        where: {
          [Op.and]: [
            { created_at: { [Op.gte]: new Date('2024-01-01') } },
            {
              [Op.or]: [
                { '$report.scope$': 'PUBLIC' },
                { '$report.scope$': 'RESTRICTED' },
                {
                  [Op.and]: [
                    { '$report.scope$': 'PRIVATE' },
                    { '$report.owner_id$': mockUserId },
                  ],
                },
              ],
            },
          ],
        },
      });
      const callArgs = vi.mocked(Instance.findAll).mock.calls[0];
      expect(callArgs).toBeDefined();
      expect(callArgs?.[0]?.include).toBeDefined();
    });

    it('should return empty array when no instances match criteria', async () => {
      vi.mocked(Instance.findAll).mockResolvedValue([] as any);

      const result = await listInstancesService([], mockUserId);

      expect(Instance.findAll).toHaveBeenCalledWith({
        include: [
          {
            association: 'report',
            attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
            required: true,
            include: [
              {
                association: 'map',
                attributes: ['name'],
              },
            ],
          },
        ],
        order: [['created_at', 'DESC']],
        where: {
          [Op.or]: [
            { '$report.scope$': 'PUBLIC' },
            { '$report.scope$': 'RESTRICTED' },
            {
              [Op.and]: [
                { '$report.scope$': 'PRIVATE' },
                { '$report.owner_id$': mockUserId },
              ],
            },
          ],
        },
      });
      expect(result).toEqual([]);
    });

    it('should join with Report model using INNER JOIN', async () => {
      vi.mocked(Instance.findAll).mockResolvedValue([] as any);

      await listInstancesService([], mockUserId);

      expect(Instance.findAll).toHaveBeenCalledWith({
        include: [
          {
            association: 'report',
            attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
            required: true,
            include: [
              {
                association: 'map',
                attributes: ['name'],
              },
            ],
          },
        ],
        order: [['created_at', 'DESC']],
        where: {
          [Op.or]: [
            { '$report.scope$': 'PUBLIC' },
            { '$report.scope$': 'RESTRICTED' },
            {
              [Op.and]: [
                { '$report.scope$': 'PRIVATE' },
                { '$report.owner_id$': mockUserId },
              ],
            },
          ],
        },
      });
      const callArgs = vi.mocked(Instance.findAll).mock.calls[0];
      expect(callArgs?.[0]?.include).toBeDefined();
      expect((callArgs?.[0]?.include as any)?.[0]).toHaveProperty(
        'required',
        true
      );
    });

    it('should handle undefined filters and return instances', async () => {
      const mockInstances = [
        {
          id: mockInstanceId,
          created_at: mockCreatedAt,
          report_id: mockReportId,
          report: {
            id: mockReportId,
            name: 'Test Report',
            owner_id: mockUserId,
            scope: 'PUBLIC',
            map_id: '923e4567-e89b-12d3-a456-426614674020',
            map: {
              name: 'Test Map',
            },
          },
        },
      ];

      vi.mocked(Instance.findAll).mockResolvedValue(mockInstances as any);

      const result = await listInstancesService(undefined as any, mockUserId);

      expect(Instance.findAll).toHaveBeenCalledWith({
        include: [
          {
            association: 'report',
            attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
            required: true,
            include: [
              {
                association: 'map',
                attributes: ['name'],
              },
            ],
          },
        ],
        order: [['created_at', 'DESC']],
        where: {
          [Op.or]: [
            { '$report.scope$': 'PUBLIC' },
            { '$report.scope$': 'RESTRICTED' },
            {
              [Op.and]: [
                { '$report.scope$': 'PRIVATE' },
                { '$report.owner_id$': mockUserId },
              ],
            },
          ],
        },
      });
      expect(result).toEqual([
        {
          id: mockInstanceId,
          created_at: mockCreatedAt,
          report_id: mockReportId,
          report: {
            id: mockReportId,
            name: 'Test Report',
            owner_id: mockUserId,
            scope: 'PUBLIC',
            map_id: '923e4567-e89b-12d3-a456-426614674020',
            map: {
              name: 'Test Map',
            },
          },
        },
      ]);
    });

    it('should return paginated instances with page and pageSize', async () => {
      const mockInstances = [
        {
          id: mockInstanceId,
          created_at: mockCreatedAt,
          report_id: mockReportId,
          report: {
            id: mockReportId,
            name: 'Test Report',
            owner_id: mockUserId,
            scope: 'PUBLIC',
            map_id: '923e4567-e89b-12d3-a456-426614674020',
          },
        },
      ];

      vi.mocked(Instance.findAndCountAll).mockResolvedValue({
        rows: mockInstances as any,
        count: 15,
      } as any);

      const result = await listInstancesService([], mockUserId, 1, 10);

      expect(Instance.findAndCountAll).toHaveBeenCalledWith({
        where: {
          [Op.or]: [
            { '$report.scope$': 'PUBLIC' },
            { '$report.scope$': 'RESTRICTED' },
            {
              [Op.and]: [
                { '$report.scope$': 'PRIVATE' },
                { '$report.owner_id$': mockUserId },
              ],
            },
          ],
        },
        include: [
          {
            association: 'report',
            attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
            required: true,
            include: [
              {
                association: 'map',
                attributes: ['name'],
              },
            ],
          },
        ],
        order: [['created_at', 'DESC']],
        limit: 10,
        offset: 0,
      });

      expect(Array.isArray(result)).toBe(false);
      if (!Array.isArray(result)) {
        expect(result).toEqual({
          instances: mockInstances,
          total: 15,
          page: 1,
          pageSize: 10,
        });
      }
    });

    it('should handle pagination with page 2', async () => {
      const mockInstances = [
        {
          id: mockInstanceId,
          created_at: mockCreatedAt,
          report_id: mockReportId,
          report: {
            id: mockReportId,
            name: 'Test Report',
            owner_id: mockUserId,
            scope: 'PUBLIC',
            map_id: '923e4567-e89b-12d3-a456-426614674020',
          },
        },
      ];

      vi.mocked(Instance.findAndCountAll).mockResolvedValue({
        rows: mockInstances as any,
        count: 25,
      } as any);

      const result = await listInstancesService([], mockUserId, 2, 10);

      expect(Instance.findAndCountAll).toHaveBeenCalledWith({
        where: {
          [Op.or]: [
            { '$report.scope$': 'PUBLIC' },
            { '$report.scope$': 'RESTRICTED' },
            {
              [Op.and]: [
                { '$report.scope$': 'PRIVATE' },
                { '$report.owner_id$': mockUserId },
              ],
            },
          ],
        },
        include: [
          {
            association: 'report',
            attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
            required: true,
            include: [
              {
                association: 'map',
                attributes: ['name'],
              },
            ],
          },
        ],
        order: [['created_at', 'DESC']],
        limit: 10,
        offset: 10,
      });

      expect(Array.isArray(result)).toBe(false);
      if (!Array.isArray(result)) {
        expect(result.total).toBe(25);
        expect(result.page).toBe(2);
        expect(result.pageSize).toBe(10);
      }
    });
  });
});
