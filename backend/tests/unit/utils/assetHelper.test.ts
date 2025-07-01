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
} from '../../../src/utils/assetHelper';
import { extractPrimitiveValues } from '../../../src/utils/processJson';

vi.mock('../../../src/services/asset.service', () => ({
  getAssetByDataId: vi.fn(),
}));
vi.mock('../../../src/utils/processJson', () => ({
  extractPrimitiveValues: vi.fn(),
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
});
