// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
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
  removeParentLineage,
  updateAssetService,
  updateAssetWithLineage,
} from '../../../src/services/asset.service';
import {
  ActionType,
  AssetBody,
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
    destroy: vi.fn(),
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
    const mockBodyBase: AssetBody = {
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
          id: '123e4567-e89b-12d3-a456-426614674020',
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
        order: [['last_modified', 'DESC']],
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
        order: [[AssetChange, 'created_at', 'ASC']],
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

  describe('removeParentLineage', () => {
    it('should destroy lineage when found', async () => {
      const mockParentAsset = {
        dataValues: {
          id: 'parent-id',
          AssetLineages: [
            {
              id: 'lineage-123',
              asset_id: 'child-asset-id',
              relation: RelationType.PARENT,
            },
          ],
        },
      };

      vi.mocked(Asset.findOne).mockResolvedValue(mockParentAsset as any);
      vi.mocked(AssetLineage.destroy).mockResolvedValue(1);

      await removeParentLineage(
        'parent-data-id',
        'child-asset-id',
        RelationType.PARENT,
        mockTransaction
      );

      expect(Asset.findOne).toHaveBeenCalledWith({
        where: { data_id: 'parent-data-id' },
        include: [{ model: AssetChange }, { model: AssetLineage }],
      });
      expect(AssetLineage.destroy).toHaveBeenCalledWith({
        where: { id: 'lineage-123' },
        transaction: mockTransaction,
      });
    });

    it('should not destroy lineage when parent asset not found', async () => {
      vi.mocked(Asset.findOne).mockResolvedValue(null);

      await removeParentLineage(
        'non-existent-parent',
        'child-asset-id',
        RelationType.PARENT,
        mockTransaction
      );

      expect(Asset.findOne).toHaveBeenCalledWith({
        where: { data_id: 'non-existent-parent' },
        include: [{ model: AssetChange }, { model: AssetLineage }],
      });
      expect(AssetLineage.destroy).not.toHaveBeenCalled();
    });

    it('should not destroy lineage when lineage not found in parent', async () => {
      const mockParentAsset = {
        dataValues: {
          id: 'parent-id',
          AssetLineages: [
            {
              id: 'lineage-123',
              asset_id: 'different-child-id',
              relation: RelationType.PARENT,
            },
          ],
        },
      };

      vi.mocked(Asset.findOne).mockResolvedValue(mockParentAsset as any);

      await removeParentLineage(
        'parent-data-id',
        'child-asset-id',
        RelationType.PARENT,
        mockTransaction
      );

      expect(Asset.findOne).toHaveBeenCalled();
      expect(AssetLineage.destroy).not.toHaveBeenCalled();
    });

    it('should not destroy lineage when lineage id is null', async () => {
      const mockParentAsset = {
        dataValues: {
          id: 'parent-id',
          AssetLineages: [
            {
              asset_id: 'child-asset-id',
              relation: RelationType.PARENT,
            },
          ],
        },
      };

      vi.mocked(Asset.findOne).mockResolvedValue(mockParentAsset as any);

      await removeParentLineage(
        'parent-data-id',
        'child-asset-id',
        RelationType.PARENT,
        mockTransaction
      );

      expect(Asset.findOne).toHaveBeenCalled();
      expect(AssetLineage.destroy).not.toHaveBeenCalled();
    });
  });

  describe('updateAssetService', () => {
    it('should update asset status and modified date', async () => {
      const mockSave = vi.fn().mockResolvedValue({});
      const mockSetDataValue = vi.fn();

      vi.mocked(Asset.findByPk).mockResolvedValue({
        getDataValue: vi.fn((key) => {
          if (key === 'deleted') return false;
          return undefined;
        }),
        setDataValue: mockSetDataValue,
        save: mockSave,
      } as any);
      const result = await updateAssetService(
        'asset-id',
        ActionType.DELETE,
        mockTransaction,
        'Updated Name'
      );

      expect(Asset.findByPk).toHaveBeenCalledWith('asset-id');
      expect(mockSetDataValue).toHaveBeenCalledWith('last_modified', expect.any(Date));
      expect(mockSetDataValue).toHaveBeenCalledWith('deleted', true);
      expect(mockSetDataValue).toHaveBeenCalledWith('name', 'Updated Name');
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

  describe('updateAssetWithLineage', () => {
    const mockAssetChange: AssetChangeType = {
      user_id: 'user-id',
      action: ActionType.UPDATE,
      fields: ['name', 'type'],
    };

    const mockNewLineage: AssetLineageType[] = [
      {
        asset_id: 'asset-1',
        relation: RelationType.PARENT,
      },
      {
        asset_id: 'asset-2',
        relation: RelationType.CHILD,
      },
    ];

    it('should update asset with new lineage successfully', async () => {
      const mockAsset = {
        dataValues: {
          id: 'asset-id',
          AssetLineages: [
            {
              dataValues: {
                id: 'lineage-1',
                asset_id: 'asset-3',
              },
            },
          ],
        },
      };

      const mockSave = vi.fn().mockResolvedValue({});
      const mockSetDataValue = vi.fn();

      vi.mocked(Asset.findByPk).mockResolvedValueOnce(mockAsset as any);
      vi.mocked(Asset.findByPk).mockResolvedValueOnce({
        setDataValue: mockSetDataValue,
        save: mockSave,
      } as any);

      vi.mocked(AssetLineage.create).mockResolvedValue({});
      vi.mocked(AssetLineage.findByPk).mockResolvedValue({
        destroy: vi.fn().mockResolvedValue({}),
      } as any);
      vi.mocked(AssetChange.create).mockResolvedValue({
        dataValues: { id: 'change-id' },
      } as any);
      vi.mocked(AssetField.create).mockResolvedValue({});

      await updateAssetWithLineage(
        'asset-id',
        mockAssetChange,
        mockNewLineage,
        mockTransaction
      );

      expect(Asset.findByPk).toHaveBeenCalledTimes(2);
      expect(AssetLineage.create).toHaveBeenCalledTimes(2);
      expect(AssetChange.create).toHaveBeenCalledWith(
        {
          user_id: 'user-id',
          action: ActionType.UPDATE,
          main_asset_id: 'asset-id',
        },
        { transaction: mockTransaction }
      );
      expect(mockSetDataValue).toHaveBeenCalledWith(
        'last_modified',
        expect.any(Date)
      );
      expect(mockSave).toHaveBeenCalledWith({ transaction: mockTransaction });
    });

    it('should add new lineages and remove old ones', async () => {
      const mockAsset = {
        dataValues: {
          id: 'asset-id',
          AssetLineages: [
            {
              dataValues: {
                id: 'lineage-1',
                asset_id: 'asset-1',
              },
            },
            {
              dataValues: {
                id: 'lineage-2',
                asset_id: 'asset-old',
              },
            },
          ],
        },
      };

      const mockDestroy = vi.fn().mockResolvedValue({});
      const mockSave = vi.fn().mockResolvedValue({});
      const mockSetDataValue = vi.fn();

      vi.mocked(Asset.findByPk).mockResolvedValueOnce(mockAsset as any);
      vi.mocked(Asset.findByPk).mockResolvedValueOnce({
        setDataValue: mockSetDataValue,
        save: mockSave,
      } as any);

      vi.mocked(AssetLineage.create).mockResolvedValue({});
      vi.mocked(AssetLineage.findByPk).mockResolvedValue({
        destroy: mockDestroy,
      } as any);
      vi.mocked(AssetChange.create).mockResolvedValue({
        dataValues: { id: 'change-id' },
      } as any);
      vi.mocked(AssetField.create).mockResolvedValue({});

      await updateAssetWithLineage(
        'asset-id',
        mockAssetChange,
        mockNewLineage,
        mockTransaction
      );

      expect(AssetLineage.create).toHaveBeenCalledTimes(1);
      expect(AssetLineage.create).toHaveBeenCalledWith(
        {
          asset_id: 'asset-2',
          relation: RelationType.CHILD,
          main_asset_id: 'asset-id',
        },
        { transaction: mockTransaction }
      );

      expect(AssetLineage.findByPk).toHaveBeenCalledWith('lineage-2');
      expect(AssetLineage.findByPk).not.toHaveBeenCalledWith('lineage-1');
      expect(mockDestroy).toHaveBeenCalledWith({
        transaction: mockTransaction,
      });
      expect(mockDestroy).toHaveBeenCalledTimes(1);
    });

    it('should handle empty lineage arrays', async () => {
      const mockAsset = {
        dataValues: {
          id: 'asset-id',
          AssetLineages: [],
        },
      };

      const mockSave = vi.fn().mockResolvedValue({});
      const mockSetDataValue = vi.fn();

      vi.mocked(Asset.findByPk).mockResolvedValueOnce(mockAsset as any);
      vi.mocked(Asset.findByPk).mockResolvedValueOnce({
        setDataValue: mockSetDataValue,
        save: mockSave,
      } as any);

      vi.mocked(AssetChange.create).mockResolvedValue({
        dataValues: { id: 'change-id' },
      } as any);
      vi.mocked(AssetField.create).mockResolvedValue({});

      await updateAssetWithLineage(
        'asset-id',
        mockAssetChange,
        [],
        mockTransaction
      );

      expect(AssetLineage.create).not.toHaveBeenCalled();
      expect(AssetLineage.findByPk).not.toHaveBeenCalled();
      expect(AssetChange.create).toHaveBeenCalledOnce();
    });

    it('should throw error if asset id is not provided', async () => {
      await expect(
        updateAssetWithLineage('', mockAssetChange, [], mockTransaction)
      ).rejects.toThrow('Asset id is required');
    });

    it('should throw error if asset is not found', async () => {
      vi.mocked(Asset.findByPk).mockResolvedValue(null);

      await expect(
        updateAssetWithLineage(
          'non-existent-id',
          mockAssetChange,
          [],
          mockTransaction
        )
      ).rejects.toThrow('Asset not found');
    });

    it('should handle undefined AssetLineages', async () => {
      const mockAsset = {
        dataValues: {
          id: 'asset-id',
          AssetLineages: undefined,
        },
      };

      const mockSave = vi.fn().mockResolvedValue({});
      const mockSetDataValue = vi.fn();

      vi.mocked(Asset.findByPk).mockResolvedValueOnce(mockAsset as any);
      vi.mocked(Asset.findByPk).mockResolvedValueOnce({
        setDataValue: mockSetDataValue,
        save: mockSave,
      } as any);

      vi.mocked(AssetLineage.create).mockResolvedValue({});
      vi.mocked(AssetChange.create).mockResolvedValue({
        dataValues: { id: 'change-id' },
      } as any);
      vi.mocked(AssetField.create).mockResolvedValue({});

      await updateAssetWithLineage(
        'asset-id',
        mockAssetChange,
        mockNewLineage,
        mockTransaction
      );

      expect(AssetLineage.create).toHaveBeenCalledTimes(2);
      expect(AssetLineage.findByPk).not.toHaveBeenCalled();
    });

    it('should throw error with custom message on database error', async () => {
      vi.mocked(Asset.findByPk).mockRejectedValue(
        new Error('Database connection failed')
      );

      await expect(
        updateAssetWithLineage('asset-id', mockAssetChange, [], mockTransaction)
      ).rejects.toThrow('Database connection failed');
    });

    it('should throw generic error message for unknown errors', async () => {
      vi.mocked(Asset.findByPk).mockRejectedValue('Unknown error type');

      await expect(
        updateAssetWithLineage('asset-id', mockAssetChange, [], mockTransaction)
      ).rejects.toThrow('Unknown error');
    });
  });
});
