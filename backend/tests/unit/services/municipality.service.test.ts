// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
import { Op } from 'sequelize';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { DataSource } from '../../../src/models/dataSource.model';
import { Municipality } from '../../../src/models/municipality.model';
import {
  insertAsset,
  updateAssetWithLineage,
} from '../../../src/services/asset.service';
import {
  deleteMunicipality,
  findMunicipalityById,
  findMunicipalityByNameService,
  insertMunicipalityBBDD,
  listMunicipalities,
  updateMunicipality,
} from '../../../src/services/municipality.service';
import {
  ActionType,
  AssetsType,
  RelationType,
} from '../../../src/types/asset.type';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../../../src/utils/assetHelper';
import { FilterParams } from '../../../src/types/filter.type';

vi.mock('../../../src/utils/assetHelper');
vi.mock('../../../src/services/asset.service');

vi.mock('../../../src/models/municipality.model', () => ({
  Municipality: {
    create: vi.fn(),
    findAll: vi.fn(),
    findByPk: vi.fn(),
    findOne: vi.fn(),
    getAttributes: vi.fn(),
    sequelize: {
      transaction: vi.fn(),
    },
  },
}));

vi.mock('../../../src/models/dataSource.model', () => ({
  DataSource: {
    findAll: vi.fn(),
  },
}));

describe('municipalityService', () => {
  let mockTransaction: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockTransaction = {
      commit: vi.fn().mockResolvedValue(undefined),
      rollback: vi.fn().mockResolvedValue(undefined),
      afterCommit: vi.fn(),
      LOCK: {},
    };
    vi.mocked(Municipality.sequelize!.transaction).mockResolvedValue(
      mockTransaction
    );
  });

  describe('insertMunicipalityBBDD', () => {
    test('should create municipality and link datasources with asset creation', async () => {
      const mockRequest = {
        name: 'Test Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
        dataSources: ['Source1', 'Source2'],
      };

      const mockUserId = 'user123';

      const mockMunicipalityInstance = {
        id: '1',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
        setDataSources: vi.fn().mockResolvedValue(undefined),
        reload: vi.fn(),
        dataValues: {
          id: '1',
          name: 'Test Municipality',
          region: 'Test Region',
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
          dataSources: [{ id: 'Source1' }, { id: 'Source2' }],
        },
      };

      const mockFullMunicipality = {
        ...mockMunicipalityInstance,
        dataSources: [{ id: 'Source1' }, { id: 'Source2' }],
      };

      const mockAssetBody = {
        name: 'Test Municipality',
        type: AssetsType.MUNICIPALITY,
        owner: mockUserId,
        data_id: '1',
        lineage: [],
        change: {
          user_id: mockUserId,
          action: 'CREATE',
          fields: {},
        },
      };

      vi.spyOn(Municipality, 'create').mockResolvedValue(
        mockMunicipalityInstance as any
      );
      vi.spyOn(Municipality, 'findOne').mockResolvedValue(null);
      vi.spyOn(DataSource, 'findAll').mockResolvedValue([
        { id: 'Source1' },
        { id: 'Source2' },
      ] as any);
      mockMunicipalityInstance.reload.mockResolvedValue(mockFullMunicipality);
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody as any);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await insertMunicipalityBBDD(mockRequest, mockUserId);

      expect(Municipality.create).toHaveBeenCalledWith(
        {
          name: 'Test Municipality',
          region: 'Test Region',
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
        { transaction: mockTransaction }
      );

      expect(DataSource.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['Source1', 'Source2'] } },
      });

      expect(mockMunicipalityInstance.setDataSources).toHaveBeenCalledWith(
        [{ id: 'Source1' }, { id: 'Source2' }],
        { transaction: mockTransaction }
      );

      expect(mockMunicipalityInstance.reload).toHaveBeenCalledWith({
        include: [{ model: DataSource }],
        transaction: mockTransaction,
      });

      expect(createAssetHandler).toHaveBeenCalledWith(
        mockRequest,
        [{ relationName: 'DataSources', relationType: RelationType.PARENT }],
        mockUserId,
        mockFullMunicipality.dataValues,
        mockFullMunicipality.dataValues.id,
        AssetsType.MUNICIPALITY
      );

      expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
      expect(result).toEqual(mockFullMunicipality);
    });

    test('should create municipality without datasources and create asset', async () => {
      const mockRequest = {
        name: 'Test Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      };

      const mockUserId = 'user123';

      const mockMunicipalityInstance = {
        id: '1',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
        setDataSources: vi.fn(),
        reload: vi.fn(),
        dataValues: {
          id: '1',
          name: 'Test Municipality',
          region: 'Test Region',
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      };

      const mockReloadedMunicipality = {
        id: '1',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
        dataValues: {
          id: '1',
          name: 'Test Municipality',
          region: 'Test Region',
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      };

      const mockAssetBody = {
        name: 'Test Municipality',
        type: AssetsType.MUNICIPALITY,
        owner: mockUserId,
        data_id: '1',
        lineage: [],
        change: {
          user_id: mockUserId,
          action: 'CREATE',
          fields: {},
        },
      };

      vi.spyOn(Municipality, 'create').mockResolvedValue(
        mockMunicipalityInstance as any
      );
      vi.spyOn(Municipality, 'findOne').mockResolvedValue(null);
      mockMunicipalityInstance.reload.mockResolvedValue(
        mockReloadedMunicipality
      );
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody as any);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await insertMunicipalityBBDD(mockRequest, mockUserId);

      expect(Municipality.create).toHaveBeenCalledWith(
        {
          name: 'Test Municipality',
          region: 'Test Region',
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
        { transaction: mockTransaction }
      );

      expect(DataSource.findAll).not.toHaveBeenCalled();
      expect(mockMunicipalityInstance.setDataSources).not.toHaveBeenCalled();
      expect(mockMunicipalityInstance.reload).toHaveBeenCalledWith({
        include: [{ model: DataSource }],
        transaction: mockTransaction,
      });
      expect(createAssetHandler).toHaveBeenCalledWith(
        mockRequest,
        [{ relationName: 'DataSources', relationType: RelationType.PARENT }],
        mockUserId,
        mockReloadedMunicipality.dataValues,
        mockReloadedMunicipality.dataValues.id,
        AssetsType.MUNICIPALITY
      );
      expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
      expect(result).toBeDefined();
    });
  });

  describe('listMunicipalities', () => {
    test('should return list of municipalities with associated datasources', async () => {
      const mockMunicipalities = [
        {
          id: '1',
          name: 'Test Municipality1',
          dataSources: [{ id: 'Source1' }],
        },
        {
          id: '2',
          name: 'Test Municipality2',
          dataSources: [{ id: 'Source2' }],
        },
      ];

      vi.spyOn(Municipality, 'findAll').mockResolvedValue(
        mockMunicipalities as any
      );

      const params: FilterParams[] = [];
      const result = await listMunicipalities(params);

      expect(Municipality.findAll).toHaveBeenCalledWith({
        where: {},
        include: [{ model: DataSource }],
      });
      expect(result).toEqual(mockMunicipalities);
    });

    test('should return filtered list of municipalities', async () => {
      const mockMunicipalities = [
        { id: '1', name: 'Test Municipality1', dataSources: [] },
      ];

      vi.spyOn(Municipality, 'getAttributes').mockReturnValue({
        name: { type: { constructor: { name: 'STRING' } } },
      } as any);

      const filters = [{ field: 'name', op: 'lk', value: 'Test' }];
      const expectedWhere = { name: { [Op.iLike]: '%Test%' } };

      const findAllSpy = vi
        .spyOn(Municipality, 'findAll')
        .mockResolvedValue(mockMunicipalities as any);

      const result = await listMunicipalities(filters);

      expect(findAllSpy).toHaveBeenCalledWith({
        where: expectedWhere,
        include: [{ model: DataSource }],
      });
      expect(result).toEqual(mockMunicipalities);
    });
  });

  describe('findMunicipalityById', () => {
    test('should return municipality if found', async () => {
      const mockMunicipality = {
        id: '1',
        name: 'Test Municipality',
        dataSources: [{ id: 'Source1' }],
      };

      vi.spyOn(Municipality, 'findByPk').mockResolvedValue(
        mockMunicipality as any
      );

      const result = await findMunicipalityById('1');

      expect(Municipality.findByPk).toHaveBeenCalledWith('1', {
        include: [{ model: DataSource }],
      });
      expect(result).toEqual(mockMunicipality);
    });

    test('should return null if municipality not found', async () => {
      vi.spyOn(Municipality, 'findByPk').mockResolvedValue(null);

      const result = await findMunicipalityById('unknown');

      expect(Municipality.findByPk).toHaveBeenCalledWith('unknown', {
        include: [{ model: DataSource }],
      });
      expect(result).toBeNull();
    });
  });

  describe('deleteMunicipality', () => {
    test('should delete municipality and associated asset', async () => {
      const mockId = '1';
      const mockUserId = 'user123';
      const mockDestroy = vi.fn().mockResolvedValue(undefined);
      const mockSetDataSources = vi.fn().mockResolvedValue(undefined);

      const mockMunicipality = {
        setDataSources: mockSetDataSources,
        destroy: mockDestroy,
      };

      const mockAssetData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: mockUserId,
          action: ActionType.DELETE,
        },
        assetLineage: [],
      };

      vi.spyOn(Municipality, 'findByPk').mockResolvedValue(
        mockMunicipality as any
      );
      vi.mocked(deleteAssetHandler).mockResolvedValue(mockAssetData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);

      const result = await deleteMunicipality(mockId, mockUserId);

      expect(Municipality.findByPk).toHaveBeenCalledWith(mockId);
      expect(mockSetDataSources).toHaveBeenCalledWith([], {
        transaction: mockTransaction,
      });
      expect(mockDestroy).toHaveBeenCalledWith({
        transaction: mockTransaction,
      });
      expect(deleteAssetHandler).toHaveBeenCalledWith(mockId, mockUserId);
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        mockAssetData.assetId,
        mockAssetData.assetChange,
        mockAssetData.assetLineage,
        mockTransaction
      );
      expect(result).toBe(true);
    });

    test('should throw error if municipality not found', async () => {
      vi.spyOn(Municipality, 'findByPk').mockResolvedValue(null);

      await expect(deleteMunicipality('invalid-id', 'user123')).rejects.toThrow(
        'municipality not found'
      );

      expect(Municipality.findByPk).toHaveBeenCalledWith('invalid-id');
      expect(deleteAssetHandler).not.toHaveBeenCalled();
      expect(updateAssetWithLineage).not.toHaveBeenCalled();
    });
  });

  describe('updateMunicipality', () => {
    test('should update municipality and associated asset', async () => {
      const mockId = '1';
      const mockUserId = 'user123';
      const mockBody = {
        name: 'Updated Municipality',
        region: 'Updated Region',
        geographicalBoundary: {
          minLatitude: 11,
          minLongitude: 21,
          maxLatitude: 31,
          maxLongitude: 41,
        },
        dataSources: ['Source1', 'Source2'],
      };

      const mockMunicipality = {
        id: mockId,
        name: 'Old Name',
        region: 'Old Region',
        minLatitude: 0,
        minLongitude: 0,
        maxLatitude: 0,
        maxLongitude: 0,
        setDataSources: vi.fn().mockResolvedValue(undefined),
        save: vi.fn().mockResolvedValue(undefined),
        dataSources: [],
        dataValues: {
          id: mockId,
          name: 'Old Name',
          region: 'Old Region',
          minLatitude: 0,
          minLongitude: 0,
          maxLatitude: 0,
          maxLongitude: 0,
        },
      };

      const mockUpdatedMunicipality = {
        id: mockId,
        name: 'Updated Municipality',
        region: 'Updated Region',
        minLatitude: 11,
        minLongitude: 21,
        maxLatitude: 31,
        maxLongitude: 41,
        dataSources: [{ id: 'Source1' }, { id: 'Source2' }],
        dataValues: {
          id: mockId,
          name: 'Updated Municipality',
          region: 'Updated Region',
          minLatitude: 11,
          minLongitude: 21,
          maxLatitude: 31,
          maxLongitude: 41,
          dataSources: [{ id: 'Source1' }, { id: 'Source2' }],
        },
      };

      const mockAssetData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: mockUserId,
          action: ActionType.UPDATE,
          fields: ['name'],
        },
        assetLineage: [
          {
            asset_id: 'related-asset-1',
            relation: RelationType.PARENT,
            timestap: new Date(),
          },
        ],
      };

      vi.spyOn(Municipality, 'findByPk')
        .mockResolvedValueOnce(mockMunicipality as any)
        .mockResolvedValueOnce(mockUpdatedMunicipality as any)
        .mockResolvedValueOnce(mockUpdatedMunicipality as any);
      vi.spyOn(Municipality, 'findOne').mockResolvedValue(null);
      vi.spyOn(DataSource, 'findAll').mockResolvedValue([
        { id: 'Source1' },
        { id: 'Source2' },
      ] as any);
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);

      const result = await updateMunicipality(mockId, mockBody, mockUserId);

      expect(Municipality.findByPk).toHaveBeenNthCalledWith(1, mockId, {
        include: [{ model: DataSource }],
      });
      expect(Municipality.findByPk).toHaveBeenNthCalledWith(2, mockId, {
        include: [{ model: DataSource }],
      });

      expect(mockMunicipality.name).toBe(mockBody.name);
      expect(mockMunicipality.region).toBe(mockBody.region);
      expect(mockMunicipality.minLatitude).toBe(
        mockBody.geographicalBoundary.minLatitude
      );
      expect(mockMunicipality.minLongitude).toBe(
        mockBody.geographicalBoundary.minLongitude
      );
      expect(mockMunicipality.maxLatitude).toBe(
        mockBody.geographicalBoundary.maxLatitude
      );
      expect(mockMunicipality.maxLongitude).toBe(
        mockBody.geographicalBoundary.maxLongitude
      );

      expect(mockMunicipality.save).toHaveBeenCalledWith({
        transaction: expect.anything(),
      });

      expect(DataSource.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['Source1', 'Source2'] } },
      });

      expect(mockMunicipality.setDataSources).toHaveBeenCalledWith(
        [{ id: 'Source1' }, { id: 'Source2' }],
        { transaction: expect.anything() }
      );

      expect(updateAssetHandler).toHaveBeenCalledWith(
        mockBody,
        mockId,
        mockUserId,
        mockUpdatedMunicipality.dataValues,
        [{ relationName: 'DataSources', relationType: RelationType.PARENT }]
      );

      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        mockAssetData.assetId,
        mockAssetData.assetChange,
        mockAssetData.assetLineage,
        expect.anything()
      );

      expect(result).toEqual(mockUpdatedMunicipality);
    });

    test('should clear datasources if empty array provided and update asset', async () => {
      const mockId = '1';
      const mockUserId = 'user123';
      const mockBody = {
        name: 'Updated Municipality',
        region: 'Updated Region',
        geographicalBoundary: {
          minLatitude: 11,
          minLongitude: 21,
          maxLatitude: 31,
          maxLongitude: 41,
        },
        dataSources: [],
      };

      const mockMunicipality = {
        id: mockId,
        name: 'Old Name',
        region: 'Old Region',
        minLatitude: 0,
        minLongitude: 0,
        maxLatitude: 0,
        maxLongitude: 0,
        save: vi.fn().mockResolvedValue(undefined),
        setDataSources: vi.fn().mockResolvedValue(undefined),
        dataSources: [{ id: 'ExistingSource1' }],
        dataValues: {
          id: mockId,
          name: 'Old Name',
          region: 'Old Region',
          minLatitude: 0,
          minLongitude: 0,
          maxLatitude: 0,
          maxLongitude: 0,
        },
      };

      const mockUpdatedMunicipality = {
        id: mockId,
        name: 'Updated Municipality',
        region: 'Updated Region',
        minLatitude: 11,
        minLongitude: 21,
        maxLatitude: 31,
        maxLongitude: 41,
        dataSources: [],
        dataValues: {
          id: mockId,
          name: 'Updated Municipality',
          region: 'Updated Region',
          minLatitude: 11,
          minLongitude: 21,
          maxLatitude: 31,
          maxLongitude: 41,
          dataSources: [],
        },
      };

      const mockAssetData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: mockUserId,
          action: ActionType.UPDATE,
        },
        assetLineage: [],
      };

      vi.spyOn(Municipality, 'findByPk')
        .mockResolvedValueOnce(mockMunicipality as any)
        .mockResolvedValueOnce(mockUpdatedMunicipality as any)
        .mockResolvedValueOnce(mockUpdatedMunicipality as any);
      vi.spyOn(Municipality, 'findOne').mockResolvedValue(null);
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);

      const result = await updateMunicipality(mockId, mockBody, mockUserId);

      expect(mockMunicipality.save).toHaveBeenCalledWith({
        transaction: expect.anything(),
      });
      expect(mockMunicipality.setDataSources).toHaveBeenCalledWith([], {
        transaction: expect.anything(),
      });
      expect(updateAssetHandler).toHaveBeenCalledWith(
        mockBody,
        mockId,
        mockUserId,
        mockUpdatedMunicipality.dataValues,
        [{ relationName: 'DataSources', relationType: RelationType.PARENT }]
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        mockAssetData.assetId,
        mockAssetData.assetChange,
        mockAssetData.assetLineage,
        expect.anything()
      );
      expect(result).toEqual(mockUpdatedMunicipality);
    });

    test('should throw error if municipality not found', async () => {
      vi.spyOn(Municipality, 'findByPk').mockResolvedValue(null);

      await expect(
        updateMunicipality(
          'invalid-id',
          {
            name: 'Test',
            region: 'Region',
            geographicalBoundary: {
              minLatitude: 0,
              minLongitude: 0,
              maxLatitude: 0,
              maxLongitude: 0,
            },
            dataSources: [],
          },
          'user123'
        )
      ).rejects.toThrow('municipality not found');

      expect(Municipality.findByPk).toHaveBeenCalledWith('invalid-id', {
        include: [{ model: DataSource }],
      });
      expect(updateAssetHandler).not.toHaveBeenCalled();
      expect(updateAssetWithLineage).not.toHaveBeenCalled();
    });

    test('should not update datasources if not provided in body', async () => {
      const mockId = '1';
      const mockUserId = 'user123';
      const mockBody = {
        name: 'Updated Municipality',
        region: 'Updated Region',
        geographicalBoundary: {
          minLatitude: 11,
          minLongitude: 21,
          maxLatitude: 31,
          maxLongitude: 41,
        },
      };

      const mockMunicipality = {
        id: mockId,
        name: 'Old Name',
        region: 'Old Region',
        minLatitude: 0,
        minLongitude: 0,
        maxLatitude: 0,
        maxLongitude: 0,
        save: vi.fn().mockResolvedValue(undefined),
        setDataSources: vi.fn().mockResolvedValue(undefined),
        dataSources: [{ id: 'ExistingSource1' }],
        dataValues: {
          id: mockId,
          name: 'Old Name',
          region: 'Old Region',
          minLatitude: 0,
          minLongitude: 0,
          maxLatitude: 0,
          maxLongitude: 0,
        },
      };

      const mockUpdatedMunicipality = {
        id: mockId,
        name: 'Updated Municipality',
        region: 'Updated Region',
        minLatitude: 11,
        minLongitude: 21,
        maxLatitude: 31,
        maxLongitude: 41,
        dataSources: [{ id: 'ExistingSource1' }],
        dataValues: {
          id: mockId,
          name: 'Updated Municipality',
          region: 'Updated Region',
          minLatitude: 11,
          minLongitude: 21,
          maxLatitude: 31,
          maxLongitude: 41,
          dataSources: [{ id: 'ExistingSource1' }],
        },
      };

      const mockAssetData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: mockUserId,
          action: ActionType.UPDATE,
          fields: ['name'],
        },
        assetLineage: [],
      };

      vi.spyOn(Municipality, 'findByPk')
        .mockResolvedValueOnce(mockMunicipality as any)
        .mockResolvedValueOnce(mockUpdatedMunicipality as any)
        .mockResolvedValueOnce(mockUpdatedMunicipality as any);
      vi.spyOn(Municipality, 'findOne').mockResolvedValue(null);
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);

      const result = await updateMunicipality(mockId, mockBody, mockUserId);

      expect(mockMunicipality.save).toHaveBeenCalledWith({
        transaction: expect.anything(),
      });
      expect(mockMunicipality.setDataSources).not.toHaveBeenCalled();
      expect(updateAssetHandler).toHaveBeenCalledWith(
        mockBody,
        mockId,
        mockUserId,
        mockUpdatedMunicipality.dataValues,
        [{ relationName: 'DataSources', relationType: RelationType.PARENT }]
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        mockAssetData.assetId,
        mockAssetData.assetChange,
        mockAssetData.assetLineage,
        expect.anything()
      );
      expect(result).toEqual(mockUpdatedMunicipality);
    });
  });

  describe('findMunicipalityByNameService', () => {
    test('should return municipality if found', async () => {
      const mockMunicipality = {
        id: '1',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
        dataSources: [{ id: 'Source1' }],
      };

      vi.spyOn(Municipality, 'findOne').mockResolvedValue(
        mockMunicipality as any
      );

      const result = await findMunicipalityByNameService('Test Municipality');

      expect(Municipality.findOne).toHaveBeenCalledWith({
        where: expect.objectContaining({
          attribute: expect.objectContaining({
            fn: 'unaccent',
            args: [expect.objectContaining({ col: 'name' })],
          }),
          comparator: '=',
          logic: expect.objectContaining({
            [Op.iLike]: expect.objectContaining({
              fn: 'unaccent',
              args: ['Test Municipality'],
            }),
          }),
        }),
      });
      expect(result).toEqual(mockMunicipality);
    });

    test('should return municipality with case-insensitive and accent-insensitive matching', async () => {
      const mockMunicipality = {
        id: '1',
        name: 'São Paulo',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
        dataSources: [{ id: 'Source1' }],
      };

      vi.spyOn(Municipality, 'findOne').mockResolvedValue(
        mockMunicipality as any
      );

      const result = await findMunicipalityByNameService('sao paulo');

      expect(Municipality.findOne).toHaveBeenCalledWith({
        where: expect.objectContaining({
          attribute: expect.objectContaining({
            fn: 'unaccent',
            args: [expect.objectContaining({ col: 'name' })],
          }),
          comparator: '=',
          logic: expect.objectContaining({
            [Op.iLike]: expect.objectContaining({
              fn: 'unaccent',
              args: ['sao paulo'],
            }),
          }),
        }),
      });
      expect(result).toEqual(mockMunicipality);
    });

    test('should return null if municipality not found', async () => {
      vi.spyOn(Municipality, 'findOne').mockResolvedValue(null);

      const result = await findMunicipalityByNameService(
        'Nonexistent Municipality'
      );

      expect(Municipality.findOne).toHaveBeenCalledWith({
        where: expect.objectContaining({
          attribute: expect.objectContaining({
            fn: 'unaccent',
            args: [expect.objectContaining({ col: 'name' })],
          }),
          comparator: '=',
          logic: expect.objectContaining({
            [Op.iLike]: expect.objectContaining({
              fn: 'unaccent',
              args: ['Nonexistent Municipality'],
            }),
          }),
        }),
      });
      expect(result).toBeNull();
    });

    test('should throw error if name is not provided', async () => {
      await expect(findMunicipalityByNameService('')).rejects.toThrow(
        'Name is required'
      );
      expect(Municipality.findOne).not.toHaveBeenCalled();
    });
  });
});
