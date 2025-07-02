import { beforeEach, describe, expect, it, vi } from 'vitest';
import { updateAsset } from '../../../src/controllers/asset.controller';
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
        const mockAssets = {
          'datasource-123': { dataValues: { id: 'asset-ds' } },
          source1: { dataValues: { id: 'asset-s1' } },
          source2: { dataValues: { id: 'asset-s2' } },
          'municipality-456': { dataValues: { id: 'asset-mun' } },
        };
        return mockAssets[id] || null;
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
      const userId = 'user123';
      const dataId = 'muni123';
      const entity = {
        dataSources: [{ id: 'source1' }],
      };
      const relationConfigs: RelationConfig[] = [
        { relationName: 'dataSources', relationType: RelationType.PARENT },
      ];
      vi.mocked(extractPrimitiveValues).mockReturnValue({
        name: 'Test Municipality',
      });
      vi.mocked(getAssetByDataId).mockResolvedValue({
        dataValues: { id: 'asset1' },
      });

      const result = await createAssetHandler(
        body,
        relationConfigs,
        userId,
        entity,
        dataId,
        AssetsType.MUNICIPALITY
      );

      expect(result).toEqual({
        name: 'Test Municipality',
        type: AssetsType.MUNICIPALITY,
        owner: userId,
        data_id: dataId,
        lineage: [
          {
            asset_id: 'asset1',
            relation: RelationType.PARENT,
            timestap: expect.any(Date),
          },
        ],
        change: {
          user_id: userId,
          action: ActionType.CREATE,
          fields: { name: 'Test Municipality' },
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
          'user123',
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
      ).rejects.toThrow('Invalid input parameters');
    });

    it('should handle errors from extractPrimitiveValues', async () => {
      vi.mocked(extractPrimitiveValues).mockImplementation(() => {
        throw new Error('Invalid JSON');
      });

      await expect(
        createAssetHandler(
          { name: 'Test' },
          [],
          'user123',
          {},
          'muni123',
          AssetsType.MUNICIPALITY
        )
      ).rejects.toThrow('Invalid JSON');
    });

    it('should handle empty relationConfigs gracefully', async () => {
      const body = { name: 'Test Municipality' };
      const userId = 'user123';
      const dataId = 'muni123';
      const entity = {};
      vi.mocked(extractPrimitiveValues).mockReturnValue({
        name: 'Test Municipality',
      });

      const result = await createAssetHandler(
        body,
        [],
        userId,
        entity,
        dataId,
        AssetsType.MUNICIPALITY
      );

      expect(result).toEqual({
        name: 'Test Municipality',
        type: AssetsType.MUNICIPALITY,
        owner: userId,
        data_id: dataId,
        lineage: [],
        change: {
          user_id: userId,
          action: ActionType.CREATE,
          fields: { name: 'Test Municipality' },
        },
      });
      expect(extractPrimitiveValues).toHaveBeenCalledWith(body);
      expect(getAssetByDataId).not.toHaveBeenCalled();
    });
  });

  describe('updateAssetHandler', () => {
    it('should update an asset with valid inputs', async () => {
      const body = { name: 'Updated Municipality' };
      const dataId = 'muni123';
      const userId = 'user123';
      const entity = {
        dataSources: [{ id: 'source1' }],
      };
      const relationConfigs: RelationConfig[] = [
        { relationName: 'dataSources', relationType: RelationType.PARENT },
      ];
      const transaction = {};

      vi.mocked(getAssetByDataId).mockResolvedValueOnce({
        dataValues: { id: 'asset123' },
      });
      vi.mocked(getAssetByDataId).mockResolvedValueOnce({
        dataValues: { id: 'asset1' },
      });
      vi.mocked(extractPrimitiveValues).mockReturnValue({
        name: 'Updated Municipality',
      });
      vi.mocked(updateAsset).mockResolvedValue();

      await updateAssetHandler(
        body,
        dataId,
        userId,
        entity,
        relationConfigs,
        transaction
      );

      expect(getAssetByDataId).toHaveBeenCalledWith(dataId);
      expect(extractPrimitiveValues).toHaveBeenCalledWith(body);
      expect(updateAsset).toHaveBeenCalledWith(
        'asset123',
        {
          user_id: userId,
          action: ActionType.UPDATE,
          fields: { name: 'Updated Municipality' },
        },
        [
          {
            asset_id: 'asset1',
            relation: RelationType.PARENT,
            timestap: expect.any(Date),
          },
        ],
        transaction
      );
    });

    it('should throw an error if asset is not found', async () => {
      vi.mocked(getAssetByDataId).mockResolvedValue(null);

      await expect(
        updateAssetHandler({ name: 'Test' }, 'muni123', 'user123', {}, [], {})
      ).rejects.toThrow('Asset not found');
    });

    it('should throw an error if body is missing', async () => {
      await expect(
        updateAssetHandler(null, 'muni123', 'user123', {}, [], {})
      ).rejects.toThrow('Invalid input parameters');
    });

    it('should throw an error if dataId is missing', async () => {
      await expect(
        updateAssetHandler({ name: 'Test' }, '', 'user123', {}, [], {})
      ).rejects.toThrow('Invalid input parameters');
    });

    it('should throw an error if userId is missing', async () => {
      await expect(
        updateAssetHandler({ name: 'Test' }, 'muni123', '', {}, [], {})
      ).rejects.toThrow('Invalid input parameters');
    });
  });

  describe('deleteAssetHandler', () => {
    it('should delete an asset with valid inputs', async () => {
      const dataId = 'muni123';
      const userId = 'user123';
      const transaction = {};

      vi.mocked(getAssetByDataId).mockResolvedValue({
        dataValues: { id: 'asset123' },
      });
      vi.mocked(updateAsset).mockResolvedValue();

      await deleteAssetHandler(dataId, userId, transaction);

      expect(getAssetByDataId).toHaveBeenCalledWith(dataId);
      expect(updateAsset).toHaveBeenCalledWith(
        'asset123',
        {
          user_id: userId,
          action: ActionType.DELETE,
        },
        [],
        transaction
      );
    });

    it('should throw an error if asset is not found', async () => {
      vi.mocked(getAssetByDataId).mockResolvedValue(null);

      await expect(
        deleteAssetHandler('muni123', 'user123', {})
      ).rejects.toThrow('Asset not found');
    });

    it('should throw an error if dataId is missing', async () => {
      await expect(deleteAssetHandler('', 'user123', {})).rejects.toThrow(
        'Invalid input parameters'
      );
    });

    it('should throw an error if userId is missing', async () => {
      await expect(deleteAssetHandler('muni123', '', {})).rejects.toThrow(
        'Invalid input parameters'
      );
    });

    it('should handle updateAsset errors', async () => {
      vi.mocked(getAssetByDataId).mockResolvedValue({
        dataValues: { id: 'asset123' },
      });
      vi.mocked(updateAsset).mockRejectedValue(new Error('Database error'));

      await expect(
        deleteAssetHandler('muni123', 'user123', {})
      ).rejects.toThrow('Database error');
    });
  });
});
