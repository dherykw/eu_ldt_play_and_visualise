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
import { Municipality } from '../../../src/models/municipality.model';
import {
  insertAsset,
  updateAssetWithLineage,
} from '../../../src/services/asset.service';
import {
  checkMunicipalityDependenciesService,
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
import { FilterParams } from '../../../src/types/filter.type';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../../../src/utils/assetHelper';

vi.mock('../../../src/utils/assetHelper');
vi.mock('../../../src/services/asset.service');
vi.mock('../../../src/services/deleteDependencies/deleteMunicipality.service');

vi.mock('../../../src/models/municipality.model', () => ({
  Municipality: {
    create: vi.fn(),
    findAll: vi.fn(),
    findAndCountAll: vi.fn(),
    findByPk: vi.fn(),
    findOne: vi.fn(),
    getAttributes: vi.fn(),
    sequelize: {
      transaction: vi.fn(),
    },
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

  test('filters municipal collections in the database even for an empty membership set', async () => {
    vi.mocked(Municipality.findAll).mockResolvedValue([]);
    await listMunicipalities([], undefined, undefined, false, []);
    expect(Municipality.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({
        [Op.and]: expect.arrayContaining([{ id: { [Op.in]: [] } }]),
      }) })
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
      };

      const mockUserId = 'user123';

      const mockFullMunicipality = {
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
        id: '1',
        name: 'Test Municipality',
        type: AssetsType.MUNICIPALITY,
        owner: mockUserId,
        lineage: [],
        change: {
          user_id: mockUserId,
          action: 'CREATE',
          fields: {},
        },
      };

      vi.spyOn(Municipality, 'create').mockResolvedValue(
        mockFullMunicipality as any
      );
      vi.spyOn(Municipality, 'findOne').mockResolvedValue(null);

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

      expect(createAssetHandler).toHaveBeenCalledWith(
        mockRequest,
        [],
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
        id: '1',
        name: 'Test Municipality',
        type: AssetsType.MUNICIPALITY,
        owner: mockUserId,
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

      expect(createAssetHandler).toHaveBeenCalledWith(
        mockRequest,
        [],
        mockUserId,
        mockMunicipalityInstance.dataValues,
        mockMunicipalityInstance.dataValues.id,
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
        },
        {
          id: '2',
          name: 'Test Municipality2',
        },
      ];

      vi.spyOn(Municipality, 'findAndCountAll').mockResolvedValue({
        rows: mockMunicipalities as any,
        count: 2,
      } as any);

      const params: FilterParams[] = [];
      const result = await listMunicipalities(params, 1, 10);

      expect(Municipality.findAndCountAll).toHaveBeenCalledWith({
        where: {},
        order: [['updated_at', 'DESC']],
        limit: 10,
        offset: 0,
      });
      expect(Array.isArray(result)).toBe(false);
      if (!Array.isArray(result)) {
        expect(result).toEqual({
          municipalities: mockMunicipalities,
          total: 2,
          page: 1,
          pageSize: 10,
        });
      }
    });

    test('should return filtered list of municipalities', async () => {
      const mockMunicipalities = [{ id: '1', name: 'Test Municipality1' }];

      vi.spyOn(Municipality, 'getAttributes').mockReturnValue({
        name: { type: { constructor: { name: 'STRING' } } },
      } as any);

      const filters = [{ field: 'name', op: 'lk', value: 'Test' }];
      const expectedWhere = { name: { [Op.iLike]: '%Test%' } };

      const findAndCountAllSpy = vi
        .spyOn(Municipality, 'findAndCountAll')
        .mockResolvedValue({
          rows: mockMunicipalities as any,
          count: 1,
        } as any);

      const result = await listMunicipalities(filters, 1, 10);

      expect(findAndCountAllSpy).toHaveBeenCalledWith({
        where: expectedWhere,
        order: [['updated_at', 'DESC']],
        limit: 10,
        offset: 0,
      });
      expect(Array.isArray(result)).toBe(false);
      if (!Array.isArray(result)) {
        expect(result).toEqual({
          municipalities: mockMunicipalities,
          total: 1,
          page: 1,
          pageSize: 10,
        });
      }
    });

    test('should return paginated municipalities with custom page and pageSize', async () => {
      const mockMunicipalities = [
        { id: '3', name: 'Test Municipality3' },
        { id: '4', name: 'Test Municipality4' },
      ];

      vi.spyOn(Municipality, 'findAndCountAll').mockResolvedValue({
        rows: mockMunicipalities as any,
        count: 25,
      } as any);

      const result = await listMunicipalities([], 2, 10);

      expect(Array.isArray(result)).toBe(false);
      if (!Array.isArray(result)) {
        expect(result.municipalities).toEqual(mockMunicipalities);
        expect(result.total).toBe(25);
        expect(result.page).toBe(2);
        expect(result.pageSize).toBe(10);
      }
      expect(Municipality.findAndCountAll).toHaveBeenCalledWith({
        where: {},
        order: [['updated_at', 'DESC']],
        limit: 10,
        offset: 10,
      });
    });

    test('should return simple array when page and pageSize are not provided', async () => {
      const mockMunicipalities = [
        { id: '1', name: 'Test Municipality1' },
        { id: '2', name: 'Test Municipality2' },
        { id: '3', name: 'Test Municipality3' },
      ];

      vi.spyOn(Municipality, 'findAll').mockResolvedValue(
        mockMunicipalities as any
      );

      const result = await listMunicipalities([]);

      expect(Municipality.findAll).toHaveBeenCalledWith({
        where: {},
        order: [['updated_at', 'DESC']],
      });
      expect(result).toEqual(mockMunicipalities);
      expect(Array.isArray(result)).toBe(true);
    });

    test('should return only id and name when select parameter is true', async () => {
      const mockMunicipalities = [
        {
          dataValues: {
            id: 'municipality-id-1',
            name: 'Municipality One',
          },
        },
        {
          dataValues: {
            id: 'municipality-id-2',
            name: 'Municipality Two',
          },
        },
      ];

      vi.spyOn(Municipality, 'findAll').mockResolvedValue(
        mockMunicipalities as any
      );

      const result = await listMunicipalities([], undefined, undefined, true);

      expect(Municipality.findAll).toHaveBeenCalledWith({
        where: {},
        attributes: ['id', 'name'],
        order: [['updated_at', 'DESC']],
      });
      expect(Array.isArray(result)).toBe(true);
      if (Array.isArray(result)) {
        expect(result).toEqual([
          { id: 'municipality-id-1', name: 'Municipality One' },
          { id: 'municipality-id-2', name: 'Municipality Two' },
        ]);
      }
    });

    test('should return paginated select response when select=true with pagination', async () => {
      const mockMunicipalities = [
        {
          dataValues: {
            id: 'municipality-id-1',
            name: 'Municipality One',
          },
        },
        {
          dataValues: {
            id: 'municipality-id-2',
            name: 'Municipality Two',
          },
        },
      ];

      vi.spyOn(Municipality, 'findAndCountAll').mockResolvedValue({
        rows: mockMunicipalities,
        count: 15,
      } as any);

      const result = await listMunicipalities([], 1, 10, true);

      expect(Municipality.findAndCountAll).toHaveBeenCalledWith({
        where: {},
        attributes: ['id', 'name'],
        order: [['updated_at', 'DESC']],
        limit: 10,
        offset: 0,
      });
      expect(result).toEqual({
        municipalities: [
          { id: 'municipality-id-1', name: 'Municipality One' },
          { id: 'municipality-id-2', name: 'Municipality Two' },
        ],
        total: 15,
        page: 1,
        pageSize: 10,
      });
    });
  });

  describe('findMunicipalityById', () => {
    test('should return municipality if found', async () => {
      const mockMunicipality = {
        id: '1',
        name: 'Test Municipality',
      };

      vi.spyOn(Municipality, 'findByPk').mockResolvedValue(
        mockMunicipality as any
      );

      const result = await findMunicipalityById('1');

      expect(Municipality.findByPk).toHaveBeenCalledWith('1');
      expect(result).toEqual(mockMunicipality);
    });

    test('should throw error if municipality not found', async () => {
      vi.spyOn(Municipality, 'findByPk').mockResolvedValue(null);

      await expect(findMunicipalityById('unknown')).rejects.toThrow('Municipality not found');

      expect(Municipality.findByPk).toHaveBeenCalledWith('unknown');
    });
  });

  describe('deleteMunicipality', () => {
    test('should delete municipality and associated asset', async () => {
      const mockId = '1';
      const mockUserId = 'user123';
      const mockDestroy = vi.fn().mockResolvedValue(undefined);

      const mockMunicipality = {
        dataValues: { id: mockId },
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
      expect(mockDestroy).toHaveBeenCalledWith({
        transaction: mockTransaction,
      });
      expect(deleteAssetHandler).toHaveBeenCalledWith(
        mockId,
        mockUserId,
        mockMunicipality.dataValues,
        []
      );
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
        dataValues: {
          id: mockId,
          name: 'Updated Municipality',
          region: 'Updated Region',
          minLatitude: 11,
          minLongitude: 21,
          maxLatitude: 31,
          maxLongitude: 41,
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
        name: undefined,
      };

      vi.spyOn(Municipality, 'findByPk')
        .mockResolvedValueOnce(mockMunicipality as any)
        .mockResolvedValueOnce(mockUpdatedMunicipality as any)
        .mockResolvedValueOnce(mockUpdatedMunicipality as any);
      vi.spyOn(Municipality, 'findOne').mockResolvedValue(null);
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);

      const result = await updateMunicipality(mockId, mockBody, mockUserId);

      expect(Municipality.findByPk).toHaveBeenNthCalledWith(1, mockId);
      expect(Municipality.findByPk).toHaveBeenNthCalledWith(2, mockId);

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

      expect(updateAssetHandler).toHaveBeenCalledWith(
        mockBody,
        mockId,
        mockUserId,
        mockUpdatedMunicipality.dataValues,
        []
      );

      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        mockAssetData.assetId,
        mockAssetData.assetChange,
        mockAssetData.assetLineage,
        expect.anything(),
        mockAssetData.name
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
        dataValues: {
          id: mockId,
          name: 'Updated Municipality',
          region: 'Updated Region',
          minLatitude: 11,
          minLongitude: 21,
          maxLatitude: 31,
          maxLongitude: 41,
        },
      };

      const mockAssetData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: mockUserId,
          action: ActionType.UPDATE,
        },
        assetLineage: [],
        name: undefined,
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
      expect(updateAssetHandler).toHaveBeenCalledWith(
        mockBody,
        mockId,
        mockUserId,
        mockUpdatedMunicipality.dataValues,
        []
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        mockAssetData.assetId,
        mockAssetData.assetChange,
        mockAssetData.assetLineage,
        expect.anything(),
        mockAssetData.name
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
          },
          'user123'
        )
      ).rejects.toThrow('Municipality not found');

      expect(Municipality.findByPk).toHaveBeenCalledWith('invalid-id');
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
        dataValues: {
          id: mockId,
          name: 'Updated Municipality',
          region: 'Updated Region',
          minLatitude: 11,
          minLongitude: 21,
          maxLatitude: 31,
          maxLongitude: 41,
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
        name: undefined,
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
      expect(updateAssetHandler).toHaveBeenCalledWith(
        mockBody,
        mockId,
        mockUserId,
        mockUpdatedMunicipality.dataValues,
        []
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        mockAssetData.assetId,
        mockAssetData.assetChange,
        mockAssetData.assetLineage,
        expect.anything(),
        mockAssetData.name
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

  describe('checkMunicipalityDependenciesService', () => {
    test('should return dependencies when municipality has maps', async () => {
      const municipalityId = '123e4567-e89b-12d3-a456-426614174000';
      const mockMunicipality = { id: municipalityId, name: 'Test' };
      const mockDependencies = {
        Municipality: {
          id: municipalityId,
          name: 'Test',
          Maps: [{ id: 'map1', name: 'Map 1' }],
        },
      };

      vi.mocked(Municipality.findByPk).mockResolvedValue(
        mockMunicipality as any
      );

      const { analyzeMunicipalitiesDependencies } = await import(
        '../../../src/services/deleteDependencies/deleteMunicipality.service'
      );
      vi.mocked(analyzeMunicipalitiesDependencies).mockResolvedValue(
        mockDependencies as any
      );

      const result = await checkMunicipalityDependenciesService(municipalityId);

      expect(Municipality.findByPk).toHaveBeenCalledWith(municipalityId);
      expect(analyzeMunicipalitiesDependencies).toHaveBeenCalledWith(
        municipalityId
      );
      expect(result).toEqual(mockDependencies);
    });

    test('should throw error when municipality id is not provided', async () => {
      await expect(checkMunicipalityDependenciesService('')).rejects.toThrow(
        'municipalityId is required'
      );
      expect(Municipality.findByPk).not.toHaveBeenCalled();
    });

    test('should throw error when municipality is not found', async () => {
      const municipalityId = '123e4567-e89b-12d3-a456-426614174000';

      vi.mocked(Municipality.findByPk).mockResolvedValue(null);

      await expect(
        checkMunicipalityDependenciesService(municipalityId)
      ).rejects.toThrow('Municipality not found');
    });
  });
});
