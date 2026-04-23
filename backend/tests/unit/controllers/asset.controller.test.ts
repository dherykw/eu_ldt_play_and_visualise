// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createAsset,
  getAssetById,
  listAssets,
} from '../../../src/controllers/asset.controller';
import { Asset } from '../../../src/models/asset.model';
import {
  getAssetByIdService,
  insertAsset,
  listAssetsService,
} from '../../../src/services/asset.service';
import {
  ActionType,
  AssetBody,
  AssetParams,
  RelationType,
} from '../../../src/types/asset.type';

vi.mock('../../../src/services/asset.service', () => ({
  insertAsset: vi.fn(),
  updateAssetService: vi.fn(),
  getAssetByDataId: vi.fn(),
  listAssetsService: vi.fn(),
  getAssetByIdService: vi.fn(),
  addChange: vi.fn(),
  addLineage: vi.fn(),
  deleteLineage: vi.fn(),
}));

vi.mock('../../../src/models/asset.model', () => ({
  Asset: {
    sequelize: {
      transaction: vi.fn(),
    },
    getAttributes: vi.fn(() => ({
      id: { type: { constructor: { name: 'UUID' } } },
      name: { type: { constructor: { name: 'STRING' } } },
      description: { type: { constructor: { name: 'TEXT' } } },
      createdAt: { type: { constructor: { name: 'DATE' } } },
      updatedAt: { type: { constructor: { name: 'DATE' } } },
    })),
  },
}));

vi.mock('../../../src/utils/errorUtils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/utils/errorUtils')>();
  return {
    ...actual,
    serializeErrorForLogging: vi.fn(),
  };
});

describe('asset.controller', () => {
  let mockReply: FastifyReply;
  let mockTransaction: {
    commit: () => Promise<void>;
    rollback: () => Promise<void>;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
      code: vi.fn().mockReturnThis(),
    } as unknown as FastifyReply;

    mockTransaction = {
      commit: vi.fn().mockResolvedValue(undefined),
      rollback: vi.fn().mockResolvedValue(undefined),
    };
    vi.mocked(Asset.sequelize!.transaction).mockResolvedValue(
      mockTransaction as any
    );
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('createAsset', () => {
    it('should create a asset', async () => {
      const mockBody: AssetBody = {
        name: 'Test',
        type: 'Municipality',
        data_id: '123e4567-e89b-12d3-a456-426614674020',
        owner: '123e4567-e89b-12d3-a456-426614174020',
        lineage: [
          {
            timestap: new Date('2025-06-16T10:00:00Z'),
            asset_id: '123e4567-e89b-12d3-a456-426614174500',
            relation: RelationType.PARENT,
          },
        ],
        change: {
          timestap: new Date('2025-06-17T10:00:00Z'),
          user_id: '123e4567-e89b-12d3-a456-426614174020',
          action: ActionType.CREATE,
          fields: ['Test2', 'Datasource'],
        },
      };

      vi.mocked(insertAsset).mockResolvedValue();

      await expect(
        createAsset(mockBody, mockTransaction)
      ).resolves.toBeUndefined();

      expect(insertAsset).toHaveBeenCalledWith(mockBody, mockTransaction);
    });

    it('should throw error if body is invalid', async () => {
      const mockBody: AssetBody = {
        name: '',
        type: 'Municipality',
        data_id: '123e4567-e89b-12d3-a456-426614674020',
        owner: '123e4567-e89b-12d3-a456-426614174020',
        lineage: [
          {
            timestap: new Date('2025-06-16T10:00:00Z'),
            asset_id: '123e4567-e89b-12d3-a456-426614174500',
            relation: RelationType.PARENT,
          },
        ],
        change: {
          timestap: new Date('2025-06-17T10:00:00Z'),
          user_id: '123e4567-e89b-12d3-a456-426614174020',
          action: ActionType.CREATE,
          fields: ['Test2', 'Datasource'],
        },
      };

      vi.mocked(insertAsset).mockResolvedValue();

      await expect(createAsset(mockBody, mockTransaction)).rejects.toThrow(
        'Mandatory information for assets is missing'
      );
    });

    it('should throw error if insertAsset fails', async () => {
      const mockBody: AssetBody = {
        name: 'Test',
        type: 'Municipality',
        data_id: '123e4567-e89b-12d3-a456-426614674020',
        owner: '123e4567-e89b-12d3-a456-426614174020',
        lineage: [
          {
            timestap: new Date('2025-06-16T10:00:00Z'),
            asset_id: '123e4567-e89b-12d3-a456-426614174500',
            relation: RelationType.PARENT,
          },
        ],
        change: {
          timestap: new Date('2025-06-17T10:00:00Z'),
          user_id: '123e4567-e89b-12d3-a456-426614174020',
          action: ActionType.CREATE,
          fields: ['Test2', 'Datasource'],
        },
      };

      vi.mocked(insertAsset).mockRejectedValue(new Error('Database error'));

      await expect(createAsset(mockBody, mockTransaction)).rejects.toThrow(
        'Database error'
      );
    });
  });

  describe('listAssets', () => {
    it('should list assets and return 200', async () => {
      const mockResponse = [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'Test',
          type: 'Municipality',
          owner: '123e4567-e89b-12d3-a456-426614174020',
          created_at: '2025-06-17T10:00:00Z',
          last_modified: '2025-06-17T12:00:00Z',
          deleted: false,
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174500',
          name: 'Test',
          type: 'Municipality',
          owner: '123e4567-e89b-12d3-a456-426614174020',
          created_at: '2025-06-16T10:00:00Z',
          last_modified: '2025-06-16T12:00:00Z',
          deleted: false,
        },
      ];
      const mockRequest = {
        query: {},
        raw: {
          context: {
            file: '',
            function: '',
            errorMessage: '',
          },
        } as any,
      } as FastifyRequest;

      vi.mocked(listAssetsService).mockResolvedValue(mockResponse);

      await listAssets(mockRequest as any, mockReply);

      expect(listAssetsService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 500 for unexpected errors', async () => {
      const mockRequest = {
        query: {},
        raw: {
          context: {
            file: '',
            function: '',
            errorMessage: '',
          },
        } as any,
      } as FastifyRequest;

      vi.mocked(listAssetsService).mockRejectedValue(
        new Error('Database error')
      );

      await listAssets(mockRequest as any, mockReply);

      expect(listAssetsService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error listing assets',
      });
    });

    it('should return 400 if filters query is not valid JSON', async () => {
      const mockRequest = {
        query: {
          filters: 'not-a-valid-json',
        },
        raw: {
          context: {
            file: '',
            function: '',
            errorMessage: '',
          },
        } as any,
      } as FastifyRequest;

      await listAssets(mockRequest as any, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error listing assets',
        details: 'Invalid filters format',
      });
    });
  });

  describe('getAssetById', () => {
    it('should get a asset by ID and return 200', async () => {
      const mockResponse = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'Test',
          type: 'Municipality',
          owner: '123e4567-e89b-12d3-a456-426614174020',
          created_at: '2025-06-17T10:00:00Z',
          last_modified: '2025-06-17T10:00:00Z',
          deleted: false,
          AssetLineages: [
            {
              timestap: '2025-06-16T10:00:00Z',
              asset_id: '123e4567-e89b-12d3-a456-426614174500',
              relation: 'PARENT',
            },
          ],
          AssetChanges: [
            {
              timestap: '2025-06-17T10:00:00Z',
              user_id: '123e4567-e89b-12d3-a456-426614174020',
              action: 'CREATE',
              fields: [],
            },
          ],
        },
      } as any;
      const mockRequest: FastifyRequest<{ Params: AssetParams }> = {
        params: { id: '123e4567-e89b-12d3-a456-426614174000' },
        raw: {
          context: {
            file: '',
            function: '',
            errorMessage: '',
          },
        } as any,
      } as FastifyRequest<{ Params: AssetParams }>;
      const expectedResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Test',
        type: 'Municipality',
        owner: '123e4567-e89b-12d3-a456-426614174020',
        created_at: '2025-06-17T10:00:00Z',
        last_modified: '2025-06-17T10:00:00Z',
        deleted: false,
        lineage: [
          {
            timestap: '2025-06-16T10:00:00Z',
            asset_id: '123e4567-e89b-12d3-a456-426614174500',
            relation: 'PARENT',
          },
        ],
        changes: [
          {
            timestap: '2025-06-17T10:00:00Z',
            user_id: '123e4567-e89b-12d3-a456-426614174020',
            action: 'CREATE',
            fields: [],
          },
        ],
      };

      vi.mocked(getAssetByIdService).mockResolvedValue(mockResponse);

      await getAssetById(mockRequest, mockReply);

      expect(getAssetByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(expectedResponse);
    });

    it('should return 400 if id is missing', async () => {
      const mockRequest: FastifyRequest<{ Params: AssetParams }> = {
        params: {} as AssetParams,
        raw: {
          context: {
            file: '',
            function: '',
            errorMessage: '',
          },
        } as any,
      } as FastifyRequest<{ Params: AssetParams }>;

      await getAssetById(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching asset',
        details: 'ID is required',
      });
      expect(getAssetByIdService).not.toHaveBeenCalled();
    });

    it('should return 404 if asset is not found', async () => {
      const mockRequest: FastifyRequest<{ Params: AssetParams }> = {
        params: { id: '123e4567-e89b-12d3-a456-426614174000' },
        raw: {
          context: {
            file: '',
            function: '',
            errorMessage: '',
          },
        } as any,
      } as FastifyRequest<{ Params: AssetParams }>;

      vi.mocked(getAssetByIdService).mockResolvedValue(null);

      await getAssetById(mockRequest, mockReply);

      expect(getAssetByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(404);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching asset',
        details: 'Asset not found',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      const mockRequest: FastifyRequest<{ Params: AssetParams }> = {
        params: { id: '123e4567-e89b-12d3-a456-426614174000' },
        raw: {
          context: {
            file: '',
            function: '',
            errorMessage: '',
          },
        } as any,
      } as FastifyRequest<{ Params: AssetParams }>;

      vi.mocked(getAssetByIdService).mockRejectedValue(
        new Error('Database error')
      );

      await getAssetById(mockRequest, mockReply);

      expect(getAssetByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching asset',
      });
    });
  });
});
