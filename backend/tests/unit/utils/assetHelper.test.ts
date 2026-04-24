// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAssetByDataId } from '../../../src/services/asset.service';
import {
  ActionType,
  AssetsType,
  RelationConfig,
  RelationType,
} from '../../../src/types/asset.type';
import {
  buildAssetLineage,
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../../../src/utils/assetHelper';
import { extractPrimitiveValues } from '../../../src/utils/processJson';

vi.mock('../../../src/services/asset.service', () => ({
  getAssetByDataId: vi.fn(),
}));
vi.mock('../../../src/utils/processJson', () => ({
  extractPrimitiveValues: vi.fn(),
}));
vi.mock('../../../src/controllers/asset.controller', () => ({
  updateAsset: vi.fn(),
}));

const VALID_USER_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

describe('assetHelper', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('buildAssetLineage', () => {
    it('should return an empty array if relationConfigs is empty', async () => {
      const entity = { dataSources: [], dataLayers: [] };
      const result = await buildAssetLineage(entity, []);
      expect(result).toEqual([]);
    });

    it('should handle string ID relationships (datasource_id)', async () => {
      const entity = {
        datasource_id: 'datasource-123',
      };
      const relationConfigs: RelationConfig[] = [
        { relationName: 'datasource_id', relationType: RelationType.PARENT },
      ];

      vi.mocked(getAssetByDataId).mockResolvedValue({
        dataValues: { id: 'asset-456' },
      });

      const result = await buildAssetLineage(entity, relationConfigs);

      expect(result).toEqual([
        {
          asset_id: 'asset-456',
          relation: RelationType.PARENT,
          timestap: expect.any(Date),
        },
      ]);
      expect(getAssetByDataId).toHaveBeenCalledWith('datasource-123');
    });

    it('should handle object with ID relationships', async () => {
      const entity = {
        municipality: { id: 'municipality-789' },
      };
      const relationConfigs: RelationConfig[] = [
        { relationName: 'municipality', relationType: RelationType.PARENT },
      ];

      vi.mocked(getAssetByDataId).mockResolvedValue({
        dataValues: { id: 'asset-999' },
      });

      const result = await buildAssetLineage(entity, relationConfigs);

      expect(result).toEqual([
        {
          asset_id: 'asset-999',
          relation: RelationType.PARENT,
          timestap: expect.any(Date),
        },
      ]);
      expect(getAssetByDataId).toHaveBeenCalledWith('municipality-789');
    });

    it('should handle null and undefined values gracefully', async () => {
      const entity = {
        nullProp: null,
        undefinedProp: undefined,
        emptyString: '',
      };
      const relationConfigs: RelationConfig[] = [
        { relationName: 'nullProp', relationType: RelationType.PARENT },
        { relationName: 'undefinedProp', relationType: RelationType.CHILD },
        { relationName: 'emptyString', relationType: RelationType.PARENT },
      ];

      const result = await buildAssetLineage(entity, relationConfigs);

      expect(result).toEqual([]);
      expect(getAssetByDataId).not.toHaveBeenCalled();
    });

    it('should return empty array for unsupported value types', async () => {
      const entity = {
        numberValue: 123,
        booleanValue: true,
        objectWithoutId: { name: 'test', value: 'data' },
      };
      const relationConfigs: RelationConfig[] = [
        { relationName: 'numberValue', relationType: RelationType.PARENT },
        { relationName: 'booleanValue', relationType: RelationType.CHILD },
        { relationName: 'objectWithoutId', relationType: RelationType.PARENT },
      ];

      const result = await buildAssetLineage(entity, relationConfigs);

      expect(result).toEqual([]);
      expect(getAssetByDataId).not.toHaveBeenCalled();
    });

    it('should handle mixed relationship types (string, array, object)', async () => {
      const entity = {
        datasource_id: 'datasource-123',
        dataSources: [{ id: 'source1' }, { id: 'source2' }],
        municipality: { id: 'municipality-456' },
        nullValue: null,
      };
      const relationConfigs: RelationConfig[] = [
        { relationName: 'datasource_id', relationType: RelationType.PARENT },
        { relationName: 'dataSources', relationType: RelationType.CHILD },
        { relationName: 'municipality', relationType: RelationType.PARENT },
        { relationName: 'nullValue', relationType: RelationType.CHILD },
      ];

      vi.mocked(getAssetByDataId).mockImplementation(async (id: string) => {
        const mockAssets: Record<string, { dataValues: { id: string } }> = {
          'datasource-123': { dataValues: { id: 'asset-ds' } },
          source1: { dataValues: { id: 'asset-s1' } },
          source2: { dataValues: { id: 'asset-s2' } },
          'municipality-456': { dataValues: { id: 'asset-mun' } },
        };
        return mockAssets[id] ?? null;
      });

      const result = await buildAssetLineage(entity, relationConfigs);

      expect(result).toHaveLength(4);
      expect(result).toEqual(
        expect.arrayContaining([
          {
            asset_id: 'asset-ds',
            relation: RelationType.PARENT,
            timestap: expect.any(Date),
          },
          {
            asset_id: 'asset-s1',
            relation: RelationType.CHILD,
            timestap: expect.any(Date),
          },
          {
            asset_id: 'asset-s2',
            relation: RelationType.CHILD,
            timestap: expect.any(Date),
          },
          {
            asset_id: 'asset-mun',
            relation: RelationType.PARENT,
            timestap: expect.any(Date),
          },
        ])
      );
      expect(getAssetByDataId).toHaveBeenCalledTimes(4);
    });

    it('should handle asset not found for string ID', async () => {
      const entity = {
        datasource_id: 'non-existent-id',
      };
      const relationConfigs: RelationConfig[] = [
        { relationName: 'datasource_id', relationType: RelationType.PARENT },
      ];

      vi.mocked(getAssetByDataId).mockResolvedValue(null);

      const result = await buildAssetLineage(entity, relationConfigs);

      expect(result).toEqual([]);
      expect(getAssetByDataId).toHaveBeenCalledWith('non-existent-id');
    });

    it('should return lineage for valid related entities', async () => {
      const entity = {
        dataSources: [{ id: 'source1' }, { id: 'source2' }],
      };
      const relationConfigs: RelationConfig[] = [
        { relationName: 'dataSources', relationType: RelationType.PARENT },
      ];
      vi.mocked(getAssetByDataId).mockImplementation(async (id: string) => {
        if (id === 'source1') {
          return { dataValues: { id: 'asset1' } };
        }
        if (id === 'source2') {
          return { dataValues: { id: 'asset2' } };
        }
        return null;
      });

      const result = await buildAssetLineage(entity, relationConfigs);

      expect(result).toEqual([
        {
          asset_id: 'asset1',
          relation: RelationType.PARENT,
          timestap: expect.any(Date),
        },
        {
          asset_id: 'asset2',
          relation: RelationType.PARENT,
          timestap: expect.any(Date),
        },
      ]);
      expect(getAssetByDataId).toHaveBeenCalledWith('source1');
      expect(getAssetByDataId).toHaveBeenCalledWith('source2');
    });

    it('should filter out null results when some assets are not found', async () => {
      const entity = {
        dataSources: [{ id: 'source1' }, { id: 'source2' }],
      };
      const relationConfigs: RelationConfig[] = [
        { relationName: 'dataSources', relationType: RelationType.PARENT },
      ];
      vi.mocked(getAssetByDataId).mockImplementation(async (id: string) => {
        if (id === 'source1') {
          return { dataValues: { id: 'asset1' } };
        }
        return null;
      });

      const result = await buildAssetLineage(entity, relationConfigs);

      expect(result).toEqual([
        {
          asset_id: 'asset1',
          relation: RelationType.PARENT,
          timestap: expect.any(Date),
        },
      ]);
      expect(getAssetByDataId).toHaveBeenCalledTimes(2);
      expect(getAssetByDataId).toHaveBeenCalledWith('source1');
      expect(getAssetByDataId).toHaveBeenCalledWith('source2');
    });

    it('should handle missing related entities gracefully', async () => {
      const entity = {};
      const relationConfigs: RelationConfig[] = [
        { relationName: 'dataSources', relationType: RelationType.PARENT },
      ];
      const result = await buildAssetLineage(entity, relationConfigs);
      expect(result).toEqual([]);
      expect(getAssetByDataId).not.toHaveBeenCalled();
    });

    it('should handle errors from getAssetByDataId', async () => {
      const entity = {
        dataSources: [{ id: 'source1' }],
      };
      const relationConfigs: RelationConfig[] = [
        { relationName: 'dataSources', relationType: RelationType.PARENT },
      ];
      vi.mocked(getAssetByDataId).mockRejectedValue(
        new Error('Database error')
      );

      await expect(buildAssetLineage(entity, relationConfigs)).rejects.toThrow(
        'Database error'
      );
    });
  });

  describe('createAssetHandler', () => {
    it('should create an AssetBody with valid inputs', async () => {
      const body = { name: 'Test Municipality' };
      const recordId = 'muni123';
      const entity = {
        dataSources: [{ id: 'source1' }],
      };
      const relationConfigs: RelationConfig[] = [
        { relationName: 'dataSources', relationType: RelationType.PARENT },
      ];
      vi.mocked(extractPrimitiveValues).mockReturnValue(['Test Municipality']);
      vi.mocked(getAssetByDataId).mockResolvedValue({
        dataValues: { id: 'asset1' },
      });

      const result = await createAssetHandler(
        body,
        relationConfigs,
        VALID_USER_ID,
        entity,
        recordId,
        AssetsType.MUNICIPALITY
      );

      expect(result).toEqual({
        id: recordId,
        name: 'Test Municipality',
        type: AssetsType.MUNICIPALITY,
        owner: VALID_USER_ID,
        lineage: [
          {
            asset_id: 'asset1',
            relation: RelationType.PARENT,
            timestap: expect.any(Date),
          },
        ],
        change: {
          user_id: VALID_USER_ID,
          action: ActionType.CREATE,
          fields: ['Test Municipality'],
        },
      });
      expect(extractPrimitiveValues).toHaveBeenCalledWith(body);
      expect(getAssetByDataId).toHaveBeenCalledWith('source1');
    });

    it('should throw an error if body is missing', async () => {
      await expect(
        createAssetHandler(
          null,
          [],
          VALID_USER_ID,
          {},
          'muni123',
          AssetsType.MUNICIPALITY
        )
      ).rejects.toThrow('Invalid input parameters');
    });

    it('should throw an error if userId is missing', async () => {
      await expect(
        createAssetHandler(
          { name: 'Test' },
          [],
          '',
          {},
          'muni123',
          AssetsType.MUNICIPALITY
        )
      ).rejects.toThrow('UserId is required');
    });

    it('should handle errors from extractPrimitiveValues', async () => {
      vi.mocked(extractPrimitiveValues).mockImplementation(() => {
        throw new Error('Invalid JSON');
      });

      await expect(
        createAssetHandler(
          { name: 'Test' },
          [],
          VALID_USER_ID,
          {},
          'muni123',
          AssetsType.MUNICIPALITY
        )
      ).rejects.toThrow('Invalid JSON');
    });

    it('should handle empty relationConfigs gracefully', async () => {
      const body = { name: 'Test Municipality' };
      const recordId = 'muni123';
      const entity = {};
      vi.mocked(extractPrimitiveValues).mockReturnValue(['Test Municipality']);

      const result = await createAssetHandler(
        body,
        [],
        VALID_USER_ID,
        entity,
        recordId,
        AssetsType.MUNICIPALITY
      );

      expect(result).toEqual({
        id: recordId,
        name: 'Test Municipality',
        type: AssetsType.MUNICIPALITY,
        owner: VALID_USER_ID,
        lineage: [],
        change: {
          user_id: VALID_USER_ID,
          action: ActionType.CREATE,
          fields: ['Test Municipality'],
        },
      });
      expect(extractPrimitiveValues).toHaveBeenCalledWith(body);
      expect(getAssetByDataId).not.toHaveBeenCalled();
    });
  });

  describe('updateAssetHandler', () => {
    it('should return update data with valid inputs', async () => {
      const body = { name: 'Updated Municipality' };
      const recordId = 'muni123';
      const entity = {
        dataSources: [{ id: 'source1' }],
      };
      const relationConfigs: RelationConfig[] = [
        { relationName: 'dataSources', relationType: RelationType.PARENT },
      ];

      vi.mocked(getAssetByDataId).mockResolvedValueOnce({
        dataValues: { id: 'asset123' },
      });
      vi.mocked(getAssetByDataId).mockResolvedValueOnce({
        dataValues: { id: 'asset1' },
      });
      vi.mocked(extractPrimitiveValues).mockReturnValue([
        'Updated Municipality',
      ]);

      const result = await updateAssetHandler(
        body,
        recordId,
        VALID_USER_ID,
        entity,
        relationConfigs
      );

      expect(result).toEqual({
        assetId: 'asset123',
        assetChange: {
          user_id: VALID_USER_ID,
          action: ActionType.UPDATE,
          fields: ['Updated Municipality'],
        },
        assetLineage: [
          {
            asset_id: 'asset1',
            relation: RelationType.PARENT,
            timestap: expect.any(Date),
          },
        ],
        name: 'Updated Municipality',
      });
      expect(getAssetByDataId).toHaveBeenCalledWith(recordId);
      expect(extractPrimitiveValues).toHaveBeenCalledWith(body);
    });

    it('should throw an error if asset is not found', async () => {
      vi.mocked(getAssetByDataId).mockResolvedValue(null);

      await expect(
        updateAssetHandler({ name: 'Test' }, 'muni123', VALID_USER_ID, {}, [])
      ).rejects.toThrow('Asset not found');
    });

    it('should throw an error if body is missing', async () => {
      await expect(
        updateAssetHandler(null, 'muni123', VALID_USER_ID, {}, [])
      ).rejects.toThrow('Invalid input parameters');
    });

    it('should throw an error if recordId is missing', async () => {
      await expect(
        updateAssetHandler({ name: 'Test' }, '', VALID_USER_ID, {}, [])
      ).rejects.toThrow('Invalid input parameters');
    });

    it('should throw an error if userId is missing', async () => {
      await expect(
        updateAssetHandler({ name: 'Test' }, 'muni123', '', {}, [])
      ).rejects.toThrow('UserId is required');
    });
  });

  describe('deleteAssetHandler', () => {
    it('should return delete data with valid inputs', async () => {
      const recordId = 'muni123';
      const mockEntity = { id: 'asset123' };
      const relationConfigs: RelationConfig[] = [];

      vi.mocked(getAssetByDataId).mockResolvedValue({
        dataValues: mockEntity,
      });

      const result = await deleteAssetHandler(recordId, VALID_USER_ID, mockEntity, relationConfigs);

      expect(result).toEqual({
        assetId: 'asset123',
        assetChange: {
          user_id: VALID_USER_ID,
          action: ActionType.DELETE,
        },
        assetLineage: [],
      });
      expect(getAssetByDataId).toHaveBeenCalledWith(recordId);
    });

    it('should throw an error if asset is not found', async () => {
      const mockEntity = {};
      const relationConfigs: RelationConfig[] = [];
      vi.mocked(getAssetByDataId).mockResolvedValue(null);

      await expect(
        deleteAssetHandler('muni123', VALID_USER_ID, mockEntity, relationConfigs)
      ).rejects.toThrow('Asset not found');
    });

    it('should throw an error if recordId is missing', async () => {
      const mockEntity = {};
      const relationConfigs: RelationConfig[] = [];
      await expect(deleteAssetHandler('', VALID_USER_ID, mockEntity, relationConfigs)).rejects.toThrow(
        'Invalid input parameters'
      );
    });

    it('should throw an error if userId is missing', async () => {
      const mockEntity = {};
      const relationConfigs: RelationConfig[] = [];
      await expect(deleteAssetHandler('muni123', '', mockEntity, relationConfigs)).rejects.toThrow(
        'UserId is required'
      );
    });
  });
});
