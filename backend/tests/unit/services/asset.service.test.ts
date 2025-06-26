import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Asset } from '../../../src/models/asset.model';
import { AssetChange } from '../../../src/models/assetChange.model';
import { AssetField } from '../../../src/models/assetField.model';
import { AssetLineage } from '../../../src/models/assetLineage.model';
import {
  addChange,
  addLineage,
  deleteLineage,
  getAssetByDataId,
  getAssetByIdService,
  insertAsset,
  listAssetsService,
  updateAssetService,
} from '../../../src/services/asset.service';
import {
  ActionType,
  AssetChangeType,
  AssetLineageType,
  RelationType,
} from '../../../src/types/asset.type';

vi.mock('../../../src/models/asset.model', () => ({
  Asset: {
    create: vi.fn(),
    findByPk: vi.fn(),
    findOne: vi.fn(),
    findAll: vi.fn(),
  },
}));

vi.mock('../../../src/models/assetChange.model', () => ({
  AssetChange: {
    create: vi.fn(),
  },
}));

vi.mock('../../../src/models/assetField.model', () => ({
  AssetField: {
    create: vi.fn(),
  },
}));

vi.mock('../../../src/models/assetLineage.model', () => ({
  AssetLineage: {
    create: vi.fn(),
    findByPk: vi.fn(),
  },
}));

vi.mock('../src/utils/buildQueryFilter', () => ({
  buildQuery: vi.fn().mockReturnValue({ owner: '123' }),
}));

describe('asset.service', () => {
  let mockTransaction: {
    commit: () => Promise<void>;
    rollback: () => Promise<void>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockTransaction = {
      commit: vi.fn().mockResolvedValue(undefined),
      rollback: vi.fn().mockResolvedValue(undefined),
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('createAssetService', () => {
    const mockBodyBase = {
      name: 'Test',
      type: 'Municipality',
      data_id: '123e4567-e89b-12d3-a456-426614674020',
      owner: '123e4567-e89b-12d3-a456-426614174020',
      lineage: [
        {
          asset_id: '123e4567-e89b-12d3-a456-426614174500',
          relation: RelationType.PARENT,
        },
      ],
      change: {
        user_id: '123e4567-e89b-12d3-a456-426614174020',
        action: ActionType.CREATE,
        fields: ['Test2', 'Datasource'],
      },
    };

    it('should create a asset', async () => {
      const mockAssetId = 'asset-id';
      const mockAssetChangeId = 'change-id';

      vi.mocked(Asset.create).mockResolvedValue({
        dataValues: { id: mockAssetId },
      } as any);
      vi.mocked(AssetChange.create).mockResolvedValue({
        dataValues: { id: mockAssetChangeId },
      } as any);
      vi.mocked(AssetField.create).mockResolvedValue({});
      vi.mocked(AssetLineage.create).mockResolvedValue({});

      await insertAsset(mockBodyBase, mockTransaction);
      expect(Asset.create).toHaveBeenCalledWith(
        {
          name: 'Test',
          type: 'Municipality',
          data_id: '123e4567-e89b-12d3-a456-426614674020',
          owner: '123e4567-e89b-12d3-a456-426614174020',
        },
        { transaction: mockTransaction }
      );

      expect(AssetChange.create).toHaveBeenCalledWith(
        {
          user_id: '123e4567-e89b-12d3-a456-426614174020',
          action: ActionType.CREATE,
          main_asset_id: mockAssetId,
        },
        { transaction: mockTransaction }
      );
      expect(AssetField.create).toHaveBeenCalledTimes(2);
      expect(AssetLineage.create).toHaveBeenCalledTimes(1);
    });

    it('should create asset lineage', async () => {
      const lineage: AssetLineageType = {
        asset_id: 'parent-id',
        relation: RelationType.PARENT,
      };

      await addLineage('main-id', lineage, mockTransaction);

      expect(AssetLineage.create).toHaveBeenCalledWith(
        {
          asset_id: 'parent-id',
          relation: RelationType.PARENT,
          main_asset_id: 'main-id',
        },
        { transaction: mockTransaction }
      );
    });

    it('should create asset change and fields', async () => {
      const change: AssetChangeType = {
        user_id: 'user-id',
        action: ActionType.CREATE,
        fields: ['name', 'type'],
      };

      vi.mocked(AssetChange.create).mockResolvedValue({
        dataValues: { id: 'change-id' },
      } as any);
      vi.mocked(AssetField.create).mockResolvedValue({});

      await addChange('main-id', change, mockTransaction);

      expect(AssetChange.create).toHaveBeenCalledWith(
        {
          user_id: 'user-id',
          action: ActionType.CREATE,
          main_asset_id: 'main-id',
        },
        { transaction: mockTransaction }
      );

      expect(AssetField.create).toHaveBeenCalledTimes(2);
    });
  });

  describe('listAssetsService', () => {
    it('should list assets with filter and includes', async () => {
      const mockAssets = [
        {
          dataValues: {
            id: '1',
            name: 'Asset 1',
            type: 'Municipality',
            owner: 'owner-1',
            created_at: new Date('2024-01-01T00:00:00Z'),
            last_modified: new Date('2024-01-02T00:00:00Z'),
            deleted: false,
          },
        },
        {
          dataValues: {
            id: '2',
            name: 'Asset 2',
            type: 'Datasource',
            owner: 'owner-2',
            created_at: new Date('2024-01-03T00:00:00Z'),
            last_modified: new Date('2024-01-04T00:00:00Z'),
            deleted: true,
          },
        },
      ];

      vi.mocked(Asset.findAll).mockResolvedValue(mockAssets as any);

      const result = await listAssetsService([]);

      expect(result).toEqual([
        {
          id: '1',
          name: 'Asset 1',
          type: 'Municipality',
          owner: 'owner-1',
          created_at: '2024-01-01T00:00:00.000Z',
          last_modified: '2024-01-02T00:00:00.000Z',
          deleted: false,
        },
        {
          id: '2',
          name: 'Asset 2',
          type: 'Datasource',
          owner: 'owner-2',
          created_at: '2024-01-03T00:00:00.000Z',
          last_modified: '2024-01-04T00:00:00.000Z',
          deleted: true,
        },
      ]);

      expect(Asset.findAll).toHaveBeenCalledWith({
        where: {},
        include: [{ model: AssetChange }, { model: AssetLineage }],
      });
    });
  });

  describe('getAssetByIdService', () => {
    it('should return asset with full includes', async () => {
      const mockAsset = {
        dataValues: { id: 'asset-id' },
      };

      vi.mocked(Asset.findByPk).mockResolvedValue(mockAsset as any);

      const result = await getAssetByIdService('asset-id');
      expect(Asset.findByPk).toHaveBeenCalledWith('asset-id', {
        include: [
          {
            model: AssetChange,
            include: [{ model: AssetField }],
          },
          { model: AssetLineage },
        ],
      });
      expect(result).toEqual(mockAsset);
    });
  });

  describe('getAssetByDataId', () => {
    it('should return asset with changes and lineage for given data_id', async () => {
      const mockAsset = {
        id: 'asset-id',
        data_id: 'data-id-123',
        name: 'Test Asset',
        AssetChanges: [{ action: 'CREATE' }],
        AssetLineages: [{ relation: 'PARENT' }],
      };

      vi.mocked(Asset.findOne).mockResolvedValue(mockAsset as any);

      const result = await getAssetByDataId('data-id-123');

      expect(Asset.findOne).toHaveBeenCalledWith({
        where: { data_id: 'data-id-123' },
        include: [{ model: AssetChange }, { model: AssetLineage }],
      });

      expect(result).toBe(mockAsset);
    });

    it('should return null if no asset is found', async () => {
      vi.mocked(Asset.findOne).mockResolvedValue(null);

      const result = await getAssetByDataId('nonexistent-id');

      expect(result).toBeNull();
      expect(Asset.findOne).toHaveBeenCalledWith({
        where: { data_id: 'nonexistent-id' },
        include: [{ model: AssetChange }, { model: AssetLineage }],
      });
    });
  });

  describe('deleteLineage', () => {
    it('should delete lineage and return true', async () => {
      const mockDestroy = vi.fn().mockResolvedValue({});
      vi.mocked(AssetLineage.findByPk).mockResolvedValue({
        destroy: mockDestroy,
      } as any);

      const result = await deleteLineage('lineage-id', mockTransaction);
      expect(AssetLineage.findByPk).toHaveBeenCalledWith('lineage-id');
      expect(mockDestroy).toHaveBeenCalledWith({
        transaction: mockTransaction,
      });
      expect(result).toBe(true);
    });

    it('should return false if lineage not found', async () => {
      vi.mocked(AssetLineage.findByPk).mockResolvedValue(null);

      const result = await deleteLineage('non-existent-id', {});
      expect(result).toBe(false);
    });
  });

  describe('updateAssetService', () => {
    it('should update asset status and modified date', async () => {
      const mockSave = vi.fn().mockResolvedValue({});

      vi.mocked(Asset.findByPk).mockResolvedValue({
        getDataValue: vi.fn((key) => {
          if (key === 'deleted') return false;
          return undefined;
        }),
        setDataValue: vi.fn(),
        save: mockSave,
      } as any);
      const result = await updateAssetService(
        'asset-id',
        ActionType.DELETE,
        mockTransaction
      );

      expect(Asset.findByPk).toHaveBeenCalledWith('asset-id');
      expect(mockSave).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it('should return false if asset not found', async () => {
      vi.mocked(Asset.findByPk).mockResolvedValue(null);

      const result = await updateAssetService(
        'invalid-id',
        ActionType.UPDATE,
        {}
      );
      expect(result).toBe(false);
    });
  });
});
