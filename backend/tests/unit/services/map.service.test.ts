// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 */
import { Op, col, fn, where } from 'sequelize';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { Map } from '../../../src/models/map.model';
import { MapDatalayer } from '../../../src/models/mapDatalayer.model';
import { MapPlot } from '../../../src/models/mapPlot.model';
import { Municipality } from '../../../src/models/municipality.model';
import { Plot } from '../../../src/models/plot.model';
import { Report } from '../../../src/models/report.model';
import {
  insertAsset,
  updateAssetWithLineage,
} from '../../../src/services/asset.service';
import { getDataLayerByIdService } from '../../../src/services/dataLayer.service';
import {
  createMapService,
  deleteMapService,
  getMapByIdService,
  getMapByNameService,
  hasReportsActions,
  listMapsService,
  updateMapService,
  validateAndCreateMapLayers,
  validateAndCreateMapPlots,
  validateAndSetMunicipalities,
} from '../../../src/services/map.service';
import { ActionType, AssetsType } from '../../../src/types/asset.type';
import { MapScope } from '../../../src/types/map.types';
import { Roles } from '../../../src/types/roles.enum';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../../../src/utils/assetHelper';
import { generateMapImage } from '../../../src/utils/generateMapImage';
import { compressDataUrl } from '../../../src/utils/mapImageReduce';

const mockB64Image = 'data:image/png;base64,iVBORw0KGgoAA...=';
const mockStyleUrl = '7865e58e-73a2-44c2-8ecf-eed890996dd2';

const USER_PERMISSIONS = [`resource_access.tool1.roles.${Roles.USER}`];
const TECHNICIAN_PERMISSIONS = [`resource_access.tool1.roles.${Roles.TECHNICIAN}`];
const ADMIN_PERMISSIONS = [`resource_access.tool1.roles.${Roles.ADMIN}`];

vi.mock('../../../src/models/map.model', () => ({
  Map: {
    create: vi.fn(),
    findAll: vi.fn(),
    findAndCountAll: vi.fn(),
    findByPk: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    sequelize: {
      transaction: vi.fn(),
    },
  },
}));

vi.mock('../../../src/models/municipality.model', () => ({
  Municipality: {
    findAll: vi.fn(),
  },
}));

vi.mock('../../../src/models/plot.model', () => ({
  Plot: {
    findAll: vi.fn(),
  },
}));

vi.mock('../../../src/models/dataLayer.model', () => ({
  DataLayer: {
    findAll: vi.fn(),
  },
}));

vi.mock('../../../src/models/mapDatalayer.model', () => ({
  MapDatalayer: {
    bulkCreate: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
    destroy: vi.fn(),
    findAll: vi.fn(),
  },
}));

vi.mock('../../../src/models/mapPlot.model', () => ({
  MapPlot: {
    bulkCreate: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
    destroy: vi.fn(),
    findAll: vi.fn(),
  },
}));

vi.mock('../../../src/models/report.model', () => ({
  Report: {
    findAll: vi.fn(),
    findByPk: vi.fn(),
    findOne: vi.fn(),
  },
}));

vi.mock('../../../src/utils/assetHelper', () => ({
  createAssetHandler: vi.fn(),
  updateAssetHandler: vi.fn(),
  deleteAssetHandler: vi.fn(),
}));

vi.mock('../../../src/utils/mapImageReduce', () => ({
  compressDataUrl: vi.fn(),
}));

vi.mock('../../../src/utils/generateMapImage', () => ({
  compressDataUrl: vi.fn(),
  generateMapImage: vi.fn(),
}));

vi.mock('../../../src/services/asset.service', () => ({
  insertAsset: vi.fn(),
  updateAssetWithLineage: vi.fn(),
}));

vi.mock('../../../src/services/deleteDependencies/deleteMap.service', () => ({
  analyzeMapDependencies: vi.fn(),
}));

vi.mock('../../../src/providers/provider-resolver', () => ({
  authProvider: {
    getUserInfo: vi.fn(),
  },
}));

vi.mock('../../../src/services/dataLayer.service', () => ({
  getDataLayerByIdService: vi.fn(),
}));

describe('map.service', () => {
  let mockTransaction: {
    commit: () => Promise<void>;
    rollback: () => Promise<void>;
    afterCommit: (callback: Function) => void;
    LOCK: any;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockTransaction = {
      commit: vi.fn().mockResolvedValue(undefined),
      rollback: vi.fn().mockResolvedValue(undefined),
      afterCommit: vi.fn(),
      LOCK: {},
    };
    vi.mocked(Map.sequelize?.transaction as any).mockResolvedValue(mockTransaction);
    vi.mocked(compressDataUrl).mockResolvedValue(mockB64Image);
    vi.mocked(DataLayer.findAll).mockResolvedValue([]);
    vi.mocked(Plot.findAll).mockResolvedValue([]);
    vi.mocked(MapPlot.findAll).mockResolvedValue([]);
    vi.mocked(getDataLayerByIdService).mockResolvedValue({
      id: 'style-layer-id',
      name: 'Style Layer',
    } as any);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('createMapService', () => {
    const mockBodyBase = {
      name: 'TestMap',
      description: 'Description Test',
      style_url: mockStyleUrl,
      scope: MapScope.PRIVATE,
      layers: [],
      plots: [],
      municipalities: [],
    };

    it('should create a map', async () => {
      const mockBody = {
        ...mockBodyBase,
        layers: [
          {
            id: 'lay1',
            configuration: { key: 'lay1-key' },
          },
        ],
        plots: [
          {
            id: 'plot1',
            configuration: { key: 'plot1-key' },
          },
        ],
      };
      const mockMap = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          description: 'Description Test',
          owner_id: 'user-id-123',
          style_url: mockStyleUrl,
          map_image: mockB64Image,
          scope_type: MapScope.PRIVATE,
          DataLayers: [
            {
              dataValues: {
                id: 'lay1',
                name: 'layer1',
                configuration: { key: 'lay1-key' },
              },
            },
          ],
          Plots: [
            {
              dataValues: {
                id: 'plot1',
                name: 'plot',
                configuration: { key: 'plot1-key' },
              },
            },
          ],
        },
        reload: vi.fn(),
        setMunicipalities: vi.fn(),
        update: vi.fn(),
      };
      const mockPlots = [{ dataValues: { id: 'plot1' } }];
      const mockDataLayers = [{ dataValues: { id: 'lay1' } }];
      const mockAssetBody = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestMap',
        type: AssetsType.MAP,
        owner: 'user-id-123',
        lineage: [],
        change: {
          user_id: 'user-id-123',
          action: ActionType.CREATE,
          fields: [],
        },
      } as any;
      const relationAsset = [
        {
          relationName: 'style_url',
          relationType: 'USES',
        },
        {
          relationName: 'Municipalities',
          relationType: 'USES',
        },
        {
          relationName: 'DataLayers',
          relationType: 'USES',
        },
        {
          relationName: 'Plots',
          relationType: 'USES',
        }
      ];

      vi.mocked(Map.create).mockResolvedValue(mockMap);
      vi.mocked(Plot.findAll).mockResolvedValue(mockPlots as any);
      vi.mocked(DataLayer.findAll).mockResolvedValue(mockDataLayers as any);
      vi.mocked(MapDatalayer.bulkCreate).mockResolvedValue([]);
      vi.mocked(MapPlot.bulkCreate).mockResolvedValue([]);
      mockMap.reload.mockResolvedValue(mockMap);
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody);
      vi.mocked(insertAsset).mockResolvedValue(undefined);
      vi.mocked(generateMapImage).mockResolvedValue(mockB64Image);

      const result = await createMapService(mockBody, 'user-id-123');

      expect(Map.create).toHaveBeenCalledWith(
        {
          name: 'TestMap',
          owner_id: 'user-id-123',
          description: 'Description Test',
          style_url: mockStyleUrl,
          map_image: '',
          scope_type: MapScope.PRIVATE,
        },
        { transaction: mockTransaction }
      );
      expect(Plot.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['plot1'] } },
        transaction: mockTransaction,
      });
      expect(DataLayer.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['lay1'] } },
        transaction: mockTransaction,
      });
      expect(createAssetHandler).toHaveBeenCalledWith(
        mockBody,
        relationAsset,
        'user-id-123',
        mockMap.dataValues,
        mockMap.dataValues.id,
        AssetsType.MAP
      );
      expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestMap',
        owner: 'user-id-123',
        description: 'Description Test',
        style_url: mockStyleUrl,
        map_image: mockB64Image,
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            configuration: { key: 'lay1-key' },
          },
        ],
        plots: [
          {
            id: 'plot1',
            configuration: { key: 'plot1-key' },
          },
        ],
        actions: {
          readOnly: false,
          reports: true,
        },
      });
    });

    it('should create a map with municipalities', async () => {
      const mockBody = {
        ...mockBodyBase,
        municipalities: ['mun1', 'mun2'],
      };
      const mockMap = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          description: 'Description Test',
          owner_id: 'user-id-123',
          style_url: mockStyleUrl,
          map_image: mockB64Image,
          scope_type: MapScope.PRIVATE,
          DataLayers: [],
          Plots: [],
        },
        reload: vi.fn(),
        setMunicipalities: vi.fn(),
        update: vi.fn(),
      };
      const mockMunicipalities = [
        { dataValues: { id: 'mun1' } },
        { dataValues: { id: 'mun2' } },
      ];
      const mockAssetBody = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestMap',
        type: AssetsType.MAP,
        owner: 'user-id-123',
        lineage: [],
        change: {
          user_id: 'user-id-123',
          action: ActionType.CREATE,
          fields: [],
        },
      } as any;

      vi.mocked(Map.create).mockResolvedValue(mockMap);
      vi.mocked(Municipality.findAll).mockResolvedValue(
        mockMunicipalities as any
      );
      mockMap.reload.mockResolvedValue(mockMap);
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      await createMapService(mockBody, 'user-id-123');

      expect(Municipality.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['mun1', 'mun2'] } },
        transaction: mockTransaction,
      });
      expect(mockMap.setMunicipalities).toHaveBeenCalledWith(
        mockMunicipalities,
        { transaction: mockTransaction }
      );
    });

    it('throw a error', async () => {
      const mockBody = {
        ...mockBodyBase,
      };

      vi.mocked(Map.create).mockRejectedValue(new Error('create failed'));

      await expect(createMapService(mockBody, 'user-id-123')).rejects.toThrow(
        'create failed'
      );
    });

    it('should create a map with RESTRICTED scope including restricted_read and restricted_write', async () => {
      const mockBody = {
        ...mockBodyBase,
        scope: MapScope.RESTRICTED,
        restricted_read: ['resource_access.tool1.roles.TECHNICIAN'],
        restricted_write: ['resource_access.tool1.roles.ADMIN'],
      };
      const mockMap = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          description: 'Description Test',
          owner_id: 'user-id-123',
          style_url: mockStyleUrl,
          map_image: mockB64Image,
          scope_type: MapScope.RESTRICTED,
          restricted_read: ['resource_access.tool1.roles.TECHNICIAN'],
          restricted_write: ['resource_access.tool1.roles.ADMIN'],
          DataLayers: [],
          Plots: [],
        },
        reload: vi.fn(),
        setMunicipalities: vi.fn(),
        update: vi.fn(),
      };
      const mockAssetBody = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestMap',
        type: AssetsType.MAP,
        owner: 'user-id-123',
        lineage: [],
        change: {
          user_id: 'user-id-123',
          action: ActionType.CREATE,
          fields: [],
        },
      } as any;

      vi.mocked(Map.create).mockResolvedValue(mockMap);
      mockMap.reload.mockResolvedValue(mockMap);
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody);
      vi.mocked(insertAsset).mockResolvedValue(undefined);
      vi.mocked(generateMapImage).mockResolvedValue(mockB64Image);

      const result = await createMapService(mockBody, 'user-id-123');

      expect(Map.create).toHaveBeenCalledWith(
        {
          name: 'TestMap',
          owner_id: 'user-id-123',
          description: 'Description Test',
          style_url: mockStyleUrl,
          map_image: '',
          scope_type: MapScope.RESTRICTED,
          restricted_read: ['resource_access.tool1.roles.TECHNICIAN'],
          restricted_write: ['resource_access.tool1.roles.ADMIN'],
        },
        { transaction: mockTransaction }
      );
      expect(result.scope).toBe(MapScope.RESTRICTED);
    });
  });

  describe('createMapService error handling', () => {
    const mockBody = {
      name: 'TestMap',
      description: 'Description Test',
      style_url: mockStyleUrl,
      map_image: mockB64Image,
      scope: MapScope.PRIVATE,
      layers: [],
      plots: [],
      municipalities: [],
    };

    it('should throw an error if body is missing', async () => {
      await expect(
        createMapService(null as any, 'user-id-123')
      ).rejects.toThrow('Body and UserId are required');
    });

    it('should throw an error if userId is missing', async () => {
      await expect(createMapService(mockBody, null as any)).rejects.toThrow(
        'Body and UserId are required'
      );
    });

    it('should throw an error if map name already exists', async () => {
      vi.mocked(Map.findOne).mockResolvedValueOnce({
        id: 'existing-map-id',
        name: 'TestMap',
        dataValues: {
          id: 'existing-map-id',
          name: 'TestMap',
        },
      } as any);
      vi.mocked(DataLayer.findAll).mockResolvedValue([]);
      vi.mocked(Plot.findAll).mockResolvedValue([]);

      await expect(createMapService(mockBody, 'user-id-123')).rejects.toThrow(
        'Map name already exists'
      );
    });

    it('should throw an error if invalid DataLayer IDs are provided', async () => {
      const bodyWithInvalidLayer = {
        ...mockBody,
        layers: [{ id: 'invalid-lay', configuration: { key: 'invalid-key' } }],
      };
      vi.mocked(Map.create).mockResolvedValue({
        dataValues: { id: 'new-map-id' },
        reload: vi.fn(),
        setMunicipalities: vi.fn(),
      } as any);
      vi.mocked(DataLayer.findAll).mockResolvedValue([]);
      vi.mocked(Plot.findAll).mockResolvedValue([]);

      await expect(
        createMapService(bodyWithInvalidLayer, 'user-id-123')
      ).rejects.toThrow('Layers not found');
    });

    it('should throw an error if invalid Plot IDs are provided', async () => {
      const bodyWithInvalidPlot = {
        ...mockBody,
        plots: [{ id: 'invalid-plot', configuration: { key: 'invalid-key' } }],
      };
      vi.mocked(Map.create).mockResolvedValue({
        dataValues: { id: 'new-map-id' },
        reload: vi.fn(),
        setMunicipalities: vi.fn(),
      } as any);
      vi.mocked(Plot.findAll).mockResolvedValue([]);
      vi.mocked(DataLayer.findAll).mockResolvedValue([]);

      await expect(
        createMapService(bodyWithInvalidPlot, 'user-id-123')
      ).rejects.toThrow('Plots not found');
    });

    it('should throw an error if style_url DataLayer is not found', async () => {
      vi.mocked(getDataLayerByIdService).mockResolvedValue(null as any);

      await expect(createMapService(mockBody, 'user-id-123')).rejects.toThrow(
        'Style URL not found'
      );
    });

    it('should throw an error if invalid Municipality IDs are provided', async () => {
      const bodyWithInvalidMunicipality = {
        ...mockBody,
        municipalities: ['invalid-mun'],
      };
      vi.mocked(getDataLayerByIdService).mockResolvedValue({
        id: 'style-layer-id',
      } as any);
      vi.mocked(Municipality.findAll).mockResolvedValue([]);

      await expect(
        createMapService(bodyWithInvalidMunicipality, 'user-id-123')
      ).rejects.toThrow('Municipalities not found');
    });
  });

  describe('listMapsService', () => {
    it('should return empty array when no maps found', async () => {
      vi.mocked(Map.findAll).mockResolvedValue([]);

      const result = await listMapsService([], 'user-id', [Roles.USER], USER_PERMISSIONS);

      expect(Array.isArray(result)).toBe(true);
      expect(result).toEqual([]);
    });

    it('should return maps for USER role', async () => {
      const userId = 'user-id';
      const mockMaps = [
        {
          dataValues: {
            id: 'map-1',
            name: 'Public Map',
            owner_id: 'other-user',
            scope_type: MapScope.PUBLIC,
            style_url: mockStyleUrl,
            map_image: mockB64Image,
          },
        },
      ];

      vi.mocked(Map.findAll).mockResolvedValue(mockMaps as any);

      const result = await listMapsService([], userId, [Roles.USER], USER_PERMISSIONS);

      expect(Map.findAll).toHaveBeenCalled();
      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1);
    });

    it('should return maps for TECHNICIAN role', async () => {
      const userId = 'tech-user-id';
      const mockMaps = [
        {
          dataValues: {
            id: 'map-1',
            name: 'Public Map',
            owner_id: 'other-user',
            scope_type: MapScope.PUBLIC,
            style_url: mockStyleUrl,
            map_image: mockB64Image,
          },
        },
        {
          dataValues: {
            id: 'map-2',
            name: 'Private Map',
            owner_id: 'other-user',
            scope_type: MapScope.PRIVATE,
            style_url: mockStyleUrl,
            map_image: mockB64Image,
          },
        },
      ];

      vi.mocked(Map.findAll).mockResolvedValue(mockMaps as any);

      const result = await listMapsService([], userId, [Roles.TECHNICIAN], TECHNICIAN_PERMISSIONS);

      expect(Map.findAll).toHaveBeenCalled();
      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(2);
    });

    it('should return maps for ADMIN role', async () => {
      const userId = 'admin-user-id';
      const mockMaps = [
        {
          dataValues: {
            id: 'map-1',
            name: 'Public Map',
            owner_id: 'user-1',
            scope_type: MapScope.PUBLIC,
            style_url: mockStyleUrl,
            map_image: mockB64Image,
          },
        },
        {
          dataValues: {
            id: 'map-2',
            name: 'Private Map',
            owner_id: 'user-2',
            scope_type: MapScope.PRIVATE,
            style_url: mockStyleUrl,
            map_image: mockB64Image,
          },
        },
        {
          dataValues: {
            id: 'map-3',
            name: 'Restricted Map',
            owner_id: 'user-3',
            scope_type: MapScope.RESTRICTED,
            style_url: mockStyleUrl,
            map_image: mockB64Image,
          },
        },
      ];

      vi.mocked(Map.findAll).mockResolvedValue(mockMaps as any);

      const result = await listMapsService([], userId, [Roles.ADMIN], ADMIN_PERMISSIONS);

      expect(Map.findAll).toHaveBeenCalled();
      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(3);
    });

    it('should verify USER role database call', async () => {
      const userId = 'user-123';
      const mockMaps = [
        {
          dataValues: {
            id: 'public-map',
            name: 'Public Map',
            scope_type: MapScope.PUBLIC,
            style_url: mockStyleUrl,
            map_image: mockB64Image,
          },
        },
      ];

      vi.mocked(Map.findAll).mockResolvedValue(mockMaps as any);

      await listMapsService([], userId, [Roles.USER], USER_PERMISSIONS);

      expect(Map.findAll).toHaveBeenCalledWith({
        where: { scope_type: MapScope.PUBLIC },
        order: [['updated_at', 'DESC']],
        include: [
          {
            model: Municipality,
            as: 'Municipalities',
            through: { attributes: [] },
          },
          {
            model: DataLayer,
            as: 'styleDataLayer',
            attributes: ['id', 'name'],
          },
        ],
      });
    });

    it('should verify TECHNICIAN role database call', async () => {
      const userId = 'tech-123';
      const mockMaps = [
        {
          dataValues: {
            id: 'map-1',
            name: 'Map',
            scope_type: MapScope.PUBLIC,
            style_url: mockStyleUrl,
            map_image: mockB64Image,
          },
        },
      ];

      vi.mocked(Map.findAll).mockResolvedValue(mockMaps as any);

      await listMapsService([], userId, [Roles.TECHNICIAN], TECHNICIAN_PERMISSIONS);

      expect(Map.findAll).toHaveBeenCalledWith({
        where: {
          [Op.or]: [
            { owner_id: userId },
            { scope_type: MapScope.PUBLIC },
            { scope_type: MapScope.PRIVATE },
            {
              [Op.and]: [
                { scope_type: MapScope.RESTRICTED },
                {
                  [Op.or]: [
                    { restricted_read: { [Op.overlap]: TECHNICIAN_PERMISSIONS } },
                    { restricted_write: { [Op.overlap]: TECHNICIAN_PERMISSIONS } },
                  ],
                },
              ],
            },
          ],
        },
        order: [['updated_at', 'DESC']],
        include: [
          {
            model: Municipality,
            as: 'Municipalities',
            through: { attributes: [] },
          },
          {
            model: DataLayer,
            as: 'styleDataLayer',
            attributes: ['id', 'name'],
          },
        ],
      });
    });

    it('should verify ADMIN role database call', async () => {
      const userId = 'admin-123';
      const mockMaps = [
        {
          dataValues: {
            id: 'map-1',
            name: 'Map',
            scope_type: MapScope.RESTRICTED,
            style_url: mockStyleUrl,
            map_image: mockB64Image,
          },
        },
      ];

      vi.mocked(Map.findAll).mockResolvedValue(mockMaps as any);

      await listMapsService([], userId, [Roles.ADMIN], ADMIN_PERMISSIONS);

      expect(Map.findAll).toHaveBeenCalledWith({
        where: {},
        order: [['updated_at', 'DESC']],
        include: [
          {
            model: Municipality,
            as: 'Municipalities',
            through: { attributes: [] },
          },
          {
            model: DataLayer,
            as: 'styleDataLayer',
            attributes: ['id', 'name'],
          },
        ],
      });
    });

    it('should return paginated maps when page and pageSize are provided', async () => {
      const userId = 'user-id';
      const mockMaps = [
        {
          dataValues: {
            id: 'map-1',
            name: 'Map 1',
            owner_id: userId,
            scope_type: MapScope.PUBLIC,
            style_url: mockStyleUrl,
            map_image: mockB64Image,
          },
        },
      ];

      vi.mocked(Map.findAndCountAll).mockResolvedValue({
        rows: mockMaps as any,
        count: 1,
      } as any);

      vi.mocked(Map.findAll)
        .mockResolvedValueOnce([] as any)
        .mockResolvedValueOnce([] as any);

      const result = await listMapsService([], userId, [Roles.TECHNICIAN], TECHNICIAN_PERMISSIONS, 1, 10);

      expect(Map.findAndCountAll).toHaveBeenCalled();
      expect(Array.isArray(result)).toBe(false);
      if (!Array.isArray(result)) {
        expect(result.total).toBe(1);
        expect(result.page).toBe(1);
        expect(result.pageSize).toBe(10);
        expect(result.maps).toHaveLength(1);
      }
    });

    it('should calculate correct offset for page 2', async () => {
      const userId = 'user-id';
      const mockMaps = [
        {
          dataValues: {
            id: 'map-3',
            name: 'Map 3',
            owner_id: userId,
            scope_type: MapScope.PUBLIC,
            style_url: mockStyleUrl,
            map_image: mockB64Image,
          },
        },
      ];

      vi.mocked(Map.findAndCountAll).mockResolvedValue({
        rows: mockMaps as any,
        count: 25,
      } as any);

      vi.mocked(Map.findAll)
        .mockResolvedValueOnce([] as any)
        .mockResolvedValueOnce([] as any);

      const result = await listMapsService([], userId, [Roles.TECHNICIAN], TECHNICIAN_PERMISSIONS, 2, 10);

      expect(Map.findAndCountAll).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 10,
          offset: 10,
        })
      );

      expect(Array.isArray(result)).toBe(false);
      if (!Array.isArray(result)) {
        expect(result.total).toBe(25);
        expect(result.page).toBe(2);
        expect(result.pageSize).toBe(10);
      }
    });

    it('should return empty paginated result when no maps found', async () => {
      const userId = 'user-id';

      vi.mocked(Map.findAndCountAll).mockResolvedValue({
        rows: [] as any,
        count: 0,
      } as any);

      const result = await listMapsService([], userId, [Roles.TECHNICIAN], TECHNICIAN_PERMISSIONS, 1, 10);

      expect(Array.isArray(result)).toBe(false);
      if (!Array.isArray(result)) {
        expect(result.maps).toEqual([]);
        expect(result.total).toBe(0);
        expect(result.page).toBe(1);
        expect(result.pageSize).toBe(10);
      }
    });

    it('should return simple array when page and pageSize are not provided', async () => {
      const userId = 'user-id';
      const mockMaps = [
        {
          dataValues: {
            id: 'map-1',
            name: 'Map 1',
            owner_id: userId,
            scope_type: MapScope.PUBLIC,
            style_url: mockStyleUrl,
            map_image: mockB64Image,
          },
        },
      ];

      vi.mocked(Map.findAll)
        .mockResolvedValueOnce(mockMaps as any)
        .mockResolvedValueOnce([] as any)
        .mockResolvedValueOnce([] as any);

      const result = await listMapsService([], userId, [Roles.TECHNICIAN], TECHNICIAN_PERMISSIONS);

      expect(Map.findAndCountAll).not.toHaveBeenCalled();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should return only id and name when select parameter is true', async () => {
      const userId = 'user-id';
      const mockMaps = [
        {
          dataValues: {
            id: 'map-1',
            name: 'Map One',
          },
        },
        {
          dataValues: {
            id: 'map-2',
            name: 'Map Two',
          },
        },
      ];

      vi.mocked(Map.findAll).mockResolvedValue(mockMaps as any);

      const result = await listMapsService(
        [],
        userId,
        [Roles.TECHNICIAN],
        TECHNICIAN_PERMISSIONS,
        undefined,
        undefined,
        true
      );

      expect(Map.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          attributes: ['id', 'name'],
        })
      );

      expect(Array.isArray(result)).toBe(true);
      if (Array.isArray(result)) {
        expect(result).toEqual([
          { id: 'map-1', name: 'Map One' },
          { id: 'map-2', name: 'Map Two' },
        ]);
      }
    });

    it('should return paginated select response when select=true with pagination', async () => {
      const userId = 'user-id';
      const mockMaps = [
        {
          dataValues: {
            id: 'map-1',
            name: 'Map One',
          },
        },
        {
          dataValues: {
            id: 'map-2',
            name: 'Map Two',
          },
        },
      ];

      vi.mocked(Map.findAndCountAll).mockResolvedValue({
        rows: mockMaps,
        count: 15,
      } as any);

      const result = await listMapsService([], userId, [Roles.TECHNICIAN], TECHNICIAN_PERMISSIONS, 1, 10, true);

      expect(Map.findAndCountAll).toHaveBeenCalledWith(
        expect.objectContaining({
          attributes: ['id', 'name'],
          limit: 10,
          offset: 0,
        })
      );
      
      expect(result).toEqual({
        maps: [
          { id: 'map-1', name: 'Map One' },
          { id: 'map-2', name: 'Map Two' },
        ],
        total: 15,
        page: 1,
        pageSize: 10,
      });
    });
  });

  describe('getMapByIdService', () => {
    it('should get a map by ID', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';

      vi.mocked(Map.findByPk).mockResolvedValue({
        dataValues: {
          id: mapId,
          name: 'TestMap',
          owner_id: '123e4567-e89b-12d3-a456-426614175000',
          description: 'Description Test',
          style_url: mockStyleUrl,
          map_image: mockB64Image,
          scope_type: MapScope.PUBLIC,
          Municipalities: [],
        },
      } as any);

      const dlRows = [
        {
          DataLayers: {
            id: 'lay1',
            map_datalayer: { configuration: { a: 1 } },
          },
        },
        {
          DataLayers: {
            id: 'lay1',
            map_datalayer: { configuration: { b: 2 } },
          },
        },
      ];
      const plotRows = [
        { Plots: { id: 'plot1', map_plot: { configuration: { p: 9 } } } },
      ];

      vi.mocked(Map.findAll)
        .mockResolvedValueOnce(dlRows as any)
        .mockResolvedValueOnce(plotRows as any);

      const result = await getMapByIdService(mapId);

      expect(Map.findByPk).toHaveBeenCalledWith(mapId, {
        include: [
          {
            model: Municipality,
            as: 'Municipalities',
            through: { attributes: [] },
          },
          {
            model: DataLayer,
            as: 'styleDataLayer',
            attributes: ['id', 'name'],
          },
        ],
      });

      const firstCallArgs = vi.mocked(Map.findAll).mock.calls[0][0];
      expect(firstCallArgs).toMatchObject({
        where: { id: mapId },
        raw: true,
        nest: true,
        subQuery: false,
      });
      expect(Map.findAll).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          where: { id: mapId },
          raw: true,
          nest: true,
          subQuery: false,
          include: [
            expect.objectContaining({
              as: 'DataLayers',
              required: false,
              through: { attributes: ['id', 'configuration'] },
            }),
          ],
        })
      );

      expect(Map.findAll).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          where: { id: mapId },
          raw: true,
          nest: true,
          subQuery: false,
          include: [
            expect.objectContaining({
              as: 'Plots',
              required: false,
              through: { attributes: ['configuration'] },
            }),
          ],
        })
      );

      expect(result).toEqual({
        id: mapId,
        name: 'TestMap',
        owner: '123e4567-e89b-12d3-a456-426614175000',
        description: 'Description Test',
        style_url: mockStyleUrl,
        map_image: mockB64Image,
        scope: MapScope.PUBLIC,
        layers: [
          { id: 'lay1', configuration: { a: 1 } },
          { id: 'lay1', configuration: { b: 2 } },
        ],
        plots: [{ id: 'plot1', configuration: { p: 9 } }],
        municipalities: [],
        actions: {
          readOnly: false,
          reports: true,
        },
      });
    });

    it('should throw error if mapId is missing', async () => {
      await expect(getMapByIdService('')).rejects.toThrow('MapId is required');
      expect(Map.findByPk).not.toHaveBeenCalled();
    });

    it('should throw error if map is not found', async () => {
      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(
        getMapByIdService('123e4567-e89b-12d3-a456-426614174000')
      ).rejects.toThrow('Map not found');

      expect(Map.findByPk).toHaveBeenCalled();
    });

    it('should set actions.reports when userRoles are provided', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const userRoles = [Roles.ADMIN];

      vi.mocked(Map.findByPk).mockResolvedValue({
        dataValues: {
          id: mapId,
          name: 'TestMap',
          owner_id: '123e4567-e89b-12d3-a456-426614175000',
          description: 'Description Test',
          style_url: mockStyleUrl,
          map_image: mockB64Image,
          scope_type: MapScope.PUBLIC,
          Municipalities: [],
        },
      } as any);

      const dlRows = [
        {
          DataLayers: {
            id: 'lay1',
            map_datalayer: { configuration: { a: 1 } },
          },
        },
      ];
      const plotRows = [
        { Plots: { id: 'plot1', map_plot: { configuration: { p: 9 } } } },
      ];

      vi.mocked(Map.findAll)
        .mockResolvedValueOnce(dlRows as any)
        .mockResolvedValueOnce(plotRows as any);

      vi.mocked(Report.findOne).mockResolvedValue({
        id: 'report-id',
      } as any);

      const result = await getMapByIdService(mapId, userRoles);

      expect(result.actions.reports).toBe(true);
      expect(Report.findOne).not.toHaveBeenCalled();
    });
  });

  describe('deleteMapService', () => {
    it('should delete a map', async () => {
      const mockMap = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          owner: '123e4567-e89b-12d3-a456-426614175000',
          description: 'Description Test',
          style_url: mockStyleUrl,
          map_image: mockB64Image,
          scope: MapScope.PRIVATE,
          layers: [
            {
              id: 'lay1',
              name: 'layer1',
              configuration: { key: 'lay1-key' },
            },
          ],
          plots: [
            {
              id: 'plot1',
              name: 'plot',
              configuration: { key: 'plot1-key' },
            },
          ],
        },
        destroy: vi.fn().mockResolvedValue(undefined),
      } as any;
      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: 'user-id-123',
          action: ActionType.DELETE,
          fields: [],
        },
      } as any;
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);
      vi.mocked(deleteAssetHandler).mockResolvedValue(mockAssetsData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);

      const result = await deleteMapService(
        '123e4567-e89b-12d3-a456-426614174000',
        'user-id-123',
        mockTransaction
      );

      expect(Map.findByPk).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        {}
      );
      expect(mockMap.destroy).toHaveBeenCalledWith({
        transaction: mockTransaction,
      });
      expect(deleteAssetHandler).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        'user-id-123',
        mockMap.dataValues,
        []
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        mockAssetsData.assetId,
        mockAssetsData.assetChange,
        mockAssetsData.assetLineage,
        mockTransaction
      );
      expect(result).toEqual(true);
    });

    it('should throw error if mapId is missing', async () => {
      await expect(
        deleteMapService('', 'user-id-123', mockTransaction)
      ).rejects.toThrow('mapId is required');
      expect(Map.findByPk).not.toHaveBeenCalled();
      expect(deleteAssetHandler).not.toHaveBeenCalled();
      expect(updateAssetWithLineage).not.toHaveBeenCalled();
    });

    it('should return notFound if map does not exist', async () => {
      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(
        deleteMapService('123', 'user-id-123', mockTransaction)
      ).rejects.toThrow('map not found');

      expect(Map.findByPk).toHaveBeenCalled();
      expect(deleteAssetHandler).not.toHaveBeenCalled();
      expect(updateAssetWithLineage).not.toHaveBeenCalled();
    });

    it('should throw a error', async () => {
      const mockMap = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          owner: '123e4567-e89b-12d3-a456-426614175000',
          description: 'Description Test',
          style_url: mockStyleUrl,
          map_image: mockB64Image,
          scope: MapScope.PRIVATE,
          layers: [
            {
              id: 'lay1',
              name: 'layer1',
              configuration: { key: 'lay1-key' },
            },
          ],
          plots: [
            {
              id: 'plot1',
              name: 'plot',
              configuration: { key: 'plot1-key' },
            },
          ],
        },
        destroy: vi.fn().mockRejectedValue(new Error('delete failed')),
      } as any;
      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: 'user-id-123',
          action: ActionType.DELETE,
          fields: [],
        },
      } as any;
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);
      vi.mocked(deleteAssetHandler).mockResolvedValue(mockAssetsData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);

      await expect(
        deleteMapService(
          '123e4567-e89b-12d3-a456-426614174000',
          'user-id-123',
          mockTransaction
        )
      ).rejects.toThrow('delete failed');
    });

    it('should throw error if deleteAssetHandler fails', async () => {
      const mockMap = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          owner: '123e4567-e89b-12d3-a456-426614175000',
          description: 'Description Test',
          style_url: mockStyleUrl,
          map_image: mockB64Image,
          scope: MapScope.PRIVATE,
          layers: [],
          plots: [],
        },
        destroy: vi.fn().mockResolvedValue(undefined),
      } as any;

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);
      vi.mocked(deleteAssetHandler).mockRejectedValue(
        new Error('Asset handler error')
      );

      await expect(
        deleteMapService(
          '123e4567-e89b-12d3-a456-426614174000',
          'user-id-123',
          mockTransaction
        )
      ).rejects.toThrow('Asset handler error');

      expect(Map.findByPk).toHaveBeenCalled();
      expect(mockMap.destroy).not.toHaveBeenCalled();
      expect(deleteAssetHandler).toHaveBeenCalled();
    });

    it('should throw error if updateAssetWithLineage fails', async () => {
      const mockMap = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          owner: '123e4567-e89b-12d3-a456-426614175000',
          description: 'Description Test',
          style_url: mockStyleUrl,
          map_image: mockB64Image,
          scope: MapScope.PRIVATE,
          layers: [],
          plots: [],
        },
        destroy: vi.fn().mockResolvedValue(undefined),
      } as any;

      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: 'user-id-123',
          action: ActionType.DELETE,
          fields: [],
        },
      } as any;

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);
      vi.mocked(deleteAssetHandler).mockResolvedValue(mockAssetsData);
      vi.mocked(updateAssetWithLineage).mockRejectedValue(
        new Error('Lineage update error')
      );

      await expect(
        deleteMapService(
          '123e4567-e89b-12d3-a456-426614174000',
          'user-id-123',
          mockTransaction
        )
      ).rejects.toThrow('Lineage update error');

      expect(Map.findByPk).toHaveBeenCalled();
      expect(mockMap.destroy).toHaveBeenCalled();
      expect(deleteAssetHandler).toHaveBeenCalled();
      expect(updateAssetWithLineage).toHaveBeenCalled();
    });
  });

  describe('getMapByNameService', () => {
    it('should get a map by name', async () => {
      const mockMap = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          owner: '123e4567-e89b-12d3-a456-426614175000',
          description: 'Description Test',
          style_url: mockStyleUrl,
          map_image: mockB64Image,
          scope: MapScope.PRIVATE,
          layers: [
            {
              id: 'lay1',
              name: 'layer1',
              configuration: { key: 'lay1-key' },
            },
          ],
          plots: [
            {
              id: 'plot1',
              name: 'plot',
              configuration: { key: 'plot1-key' },
            },
          ],
        },
      } as any;
      vi.mocked(Map.findOne).mockResolvedValue(mockMap);

      const result = await getMapByNameService('TestMap');

      expect(Map.findOne).toHaveBeenCalledWith({
        where: where(fn('unaccent', col('name')), {
          [Op.iLike]: fn('unaccent', 'TestMap'),
        }),
      });
      expect(result).toEqual(mockMap);
    });

    it('should throw error if name is missing', async () => {
      await expect(getMapByNameService('')).rejects.toThrow('Name is required');
      expect(Map.findOne).not.toHaveBeenCalled();
    });

    it('should return null if map is not found', async () => {
      vi.mocked(Map.findOne).mockResolvedValue(null);

      const result = await getMapByNameService('TestMap');

      expect(Map.findOne).toHaveBeenCalled();
      expect(result).toBeNull();
    });

    describe('updateMapService error handling', () => {
      const mapId = 'test-id';
      const userId = 'user-id-123';

      const mockMap = {
        id: mapId,
        name: 'OriginalMapName',
        owner_id: userId,
        scope_type: MapScope.PRIVATE,
        DataLayers: [
          {
            dataValues: {
              id: 'lay1',
              map_datalayer: { configuration: { key: 'lay1-key' } },
            },
          },
        ],
        Plots: [
          {
            dataValues: {
              id: 'plot1',
              map_plot: { configuration: { key: 'plot1-key' } },
            },
          },
        ],
        dataValues: {
          id: mapId,
          name: 'OriginalMapName',
          owner_id: userId,
          scope_type: MapScope.PRIVATE,
          DataLayers: [
            {
              dataValues: {
                id: 'lay1',
                map_datalayer: { configuration: { key: 'lay1-key' } },
              },
            },
          ],
          Plots: [
            {
              dataValues: {
                id: 'plot1',
                map_plot: { configuration: { key: 'plot1-key' } },
              },
            },
          ],
        },
        update: vi.fn().mockResolvedValue(undefined),
        setMunicipalities: vi.fn(),
        reload: vi.fn(),
      } as any;

      beforeEach(() => {
        vi.mocked(Map.findByPk).mockResolvedValue(mockMap);
        vi.mocked(DataLayer.findAll).mockResolvedValue([
          { dataValues: { id: 'lay1' } },
        ] as any);
        vi.mocked(Plot.findAll).mockResolvedValue([
          { dataValues: { id: 'plot1' } },
        ] as any);
        vi.mocked(MapDatalayer.update).mockResolvedValue([1]);
        vi.mocked(MapDatalayer.create).mockResolvedValue(undefined);
        vi.mocked(MapDatalayer.destroy).mockResolvedValue(1);
        vi.mocked(MapDatalayer.findAll).mockResolvedValue([]);
        vi.mocked(MapPlot.update).mockResolvedValue([1]);
        vi.mocked(MapPlot.create).mockResolvedValue(undefined);
        vi.mocked(MapPlot.destroy).mockResolvedValue(1);
        vi.mocked(updateAssetHandler).mockResolvedValue({
          assetId: 'asset-123',
          assetChange: {
            user_id: userId,
            action: ActionType.UPDATE,
            fields: [],
          },
          assetLineage: [],
        });
        vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);
      });

      it('should throw an error if updating with an existing map name', async () => {
        const body = { name: 'ExistingMapName' } as any;
        vi.mocked(Map.findOne).mockResolvedValueOnce({
          id: 'another-map-id',
          name: 'ExistingMapName',
          dataValues: {
            id: 'another-map-id',
            name: 'ExistingMapName',
          },
        } as any);

        await expect(
          updateMapService(mapId, body, userId, mockTransaction)
        ).rejects.toThrow('Map name already exists');
      });

      it('should remove layers if body.layers is empty', async () => {
        const body = { layers: [] } as any;
        await updateMapService(mapId, body, userId, mockTransaction);
        expect(MapDatalayer.destroy).toHaveBeenCalledWith({
          where: { map_id: mapId },
          transaction: mockTransaction,
        });
      });

      it('should remove municipalities if body.municipalities is empty', async () => {
        const body = { municipalities: [] } as any;
        await updateMapService(mapId, body, userId, mockTransaction);
        expect(mockMap.setMunicipalities).toHaveBeenCalledWith([], {
          transaction: mockTransaction,
        });
      });

      it('should remove plots if body.plots is empty', async () => {
        const body = { plots: [] } as any;
        await updateMapService(mapId, body, userId, mockTransaction);
        expect(MapPlot.destroy).toHaveBeenCalledWith({
          where: { map_id: mapId },
          transaction: mockTransaction,
        });
      });

      it('should throw an error if invalid Plot IDs are provided during update', async () => {
        const bodyWithInvalidPlot = {
          plots: [
            { id: 'invalid-plot', configuration: { key: 'invalid-key' } },
          ],
        } as any;
        vi.mocked(Plot.findAll).mockResolvedValue([]);

        await expect(
          updateMapService(mapId, bodyWithInvalidPlot, userId, mockTransaction)
        ).rejects.toThrow('Plots not found');
      });

      it('should throw an error if a layerId does not belong to this map', async () => {
        const bodyWithInvalidLayerId = {
          layers: [
            {
              id: 'lay1',
              layerId: 'non-existent-layer-id',
              configuration: { key: 'key1' },
            },
          ],
        } as any;
        vi.mocked(MapDatalayer.findAll).mockResolvedValueOnce([] as any);
        vi.mocked(DataLayer.findAll).mockResolvedValue([
          { dataValues: { id: 'lay1' } },
        ] as any);

        await expect(
          updateMapService(
            mapId,
            bodyWithInvalidLayerId,
            userId,
            mockTransaction
          )
        ).rejects.toThrow('Layer IDs not found in this map');
      });

      it('should update existing plots and create new ones', async () => {
        const body = {
          plots: [
            { id: 'plot1', configuration: { newConfig: true } },
            { id: 'plot2', configuration: { anotherConfig: false } },
          ],
        } as any;
        vi.mocked(Plot.findAll).mockResolvedValue([
          { dataValues: { id: 'plot1' } },
          { dataValues: { id: 'plot2' } },
        ] as any);
        vi.mocked(MapPlot.update).mockResolvedValueOnce([1]); // plot1 updated
        vi.mocked(MapPlot.update).mockResolvedValueOnce([0]); // plot2 not updated, so it will be created

        await updateMapService(mapId, body, userId, mockTransaction);

        expect(MapPlot.update).toHaveBeenCalledWith(
          { configuration: { newConfig: true } },
          {
            where: { map_id: mapId, plot_id: 'plot1' },
            transaction: mockTransaction,
          }
        );
        expect(MapPlot.create).toHaveBeenCalledWith(
          {
            map_id: mapId,
            plot_id: 'plot2',
            configuration: { anotherConfig: false },
          },
          { transaction: mockTransaction }
        );
      });

      it('should throw an error if duplicate layerIds are provided during update', async () => {
        const bodyWithDuplicateLayer = {
          layers: [
            {
              id: 'lay1',
              layerId: 'same-layer-id',
              configuration: { key: 'key1' },
            },
            {
              id: 'lay2',
              layerId: 'same-layer-id',
              configuration: { key: 'key2' },
            },
          ],
        } as any;
        vi.mocked(MapDatalayer.findAll).mockResolvedValueOnce([
          {
            id: 'same-layer-id',
            datalayer_id: 'lay1',
            key: 'key1',
            configuration: { key: 'key1' },
          },
        ] as any);

        await expect(
          updateMapService(
            mapId,
            bodyWithDuplicateLayer,
            userId,
            mockTransaction
          )
        ).rejects.toThrow('Duplicate layer ID in payload: same-layer-id');
      });

      it('should throw an error if datalayer_id does not exist', async () => {
        const bodyWithInvalidDl = {
          layers: [{ id: 'non-existent-dl', configuration: { key: 'key1' } }],
        } as any;
        vi.mocked(MapDatalayer.findAll).mockResolvedValueOnce([] as any);
        vi.mocked(DataLayer.findAll).mockResolvedValue([] as any);

        await expect(
          updateMapService(mapId, bodyWithInvalidDl, userId, mockTransaction)
        ).rejects.toThrow('Layers not found');
      });

      it('should delete datalayers that are no longer in the payload', async () => {
        const bodyWithFewerLayers = {
          layers: [
            { id: 'lay1', layerId: 'mdl-0', configuration: { key: 'key1' } },
          ],
        } as any;

        vi.mocked(MapDatalayer.findAll).mockResolvedValueOnce([
          {
            id: 'mdl-0',
            datalayer_id: 'lay1',
            key: 'key1',
            configuration: { key: 'key1' },
          },
          {
            id: 'mdl-1',
            datalayer_id: 'lay2',
            key: 'key2',
            configuration: { key: 'key2' },
          },
        ] as any);
        vi.mocked(DataLayer.findAll).mockResolvedValue([
          { dataValues: { id: 'lay1' } },
        ] as any);

        await updateMapService(
          mapId,
          bodyWithFewerLayers,
          userId,
          mockTransaction
        );

        expect(MapDatalayer.destroy).toHaveBeenCalledWith({
          where: {
            id: {
              [Op.in]: ['mdl-1'],
            },
          },
          transaction: mockTransaction,
        });
      });

      it('should only update layers that actually changed', async () => {
        const body = {
          layers: [
            {
              id: 'lay1',
              layerId: 'mdl-0',
              configuration: { key: 'key1', color: 'red' },
            },
            { id: 'lay2', layerId: 'mdl-1', configuration: { key: 'key2' } },
          ],
        } as any;

        vi.mocked(MapDatalayer.findAll).mockResolvedValueOnce([
          {
            id: 'mdl-0',
            datalayer_id: 'lay1',
            key: 'key1',
            configuration: { key: 'key1' },
          },
          {
            id: 'mdl-1',
            datalayer_id: 'lay2',
            key: 'key2',
            configuration: { key: 'key2' },
          },
        ] as any);
        vi.mocked(DataLayer.findAll).mockResolvedValue([
          { dataValues: { id: 'lay1' } },
          { dataValues: { id: 'lay2' } },
        ] as any);

        await updateMapService(mapId, body, userId, mockTransaction);

        expect(MapDatalayer.update).toHaveBeenCalledTimes(1);
        expect(MapDatalayer.update).toHaveBeenCalledWith(
          {
            configuration: { key: 'key1', color: 'red' },
            datalayer_id: 'lay1',
            key: 'key1',
          },
          {
            where: { id: 'mdl-0', map_id: mapId },
            transaction: mockTransaction,
          }
        );
        expect(MapDatalayer.create).not.toHaveBeenCalled();
      });

      it('should create new layers without layerId', async () => {
        const body = {
          layers: [{ id: 'lay1', configuration: { key: 'key1' } }],
        } as any;

        vi.mocked(MapDatalayer.findAll).mockResolvedValueOnce([] as any);
        vi.mocked(DataLayer.findAll).mockResolvedValue([
          { dataValues: { id: 'lay1' } },
        ] as any);

        await updateMapService(mapId, body, userId, mockTransaction);

        expect(MapDatalayer.create).toHaveBeenCalledWith(
          {
            map_id: mapId,
            datalayer_id: 'lay1',
            key: 'key1',
            configuration: { key: 'key1' },
          },
          { transaction: mockTransaction }
        );
      });

      it('should update municipalities if provided in body', async () => {
        const bodyWithMunicipalities = {
          municipalities: ['mun1', 'mun2'],
        } as any;
        const mockMunicipalities = [
          { dataValues: { id: 'mun1' } },
          { dataValues: { id: 'mun2' } },
        ];
        vi.mocked(Municipality.findAll).mockResolvedValue(
          mockMunicipalities as any
        );

        await updateMapService(
          mapId,
          bodyWithMunicipalities,
          userId,
          mockTransaction
        );

        expect(Municipality.findAll).toHaveBeenCalledWith({
          where: { id: { [Op.in]: ['mun1', 'mun2'] } },
          transaction: mockTransaction,
        });
        expect(mockMap.setMunicipalities).toHaveBeenCalledWith(
          mockMunicipalities,
          { transaction: mockTransaction }
        );
      });
    });
  });

  describe('updateMapService', () => {
    it('should return null if map does not exist', async () => {
      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(
        updateMapService(
          'non-existent-id',
          {} as any,
          'user-id-123',
          mockTransaction
        )
      ).rejects.toThrow('Map not found');

      expect(Map.findByPk).toHaveBeenCalledWith('non-existent-id', {
        include: [
          { model: DataLayer, as: 'DataLayers' },
          { model: Plot, as: 'Plots' },
          {
            model: Municipality,
            as: 'Municipalities',
            through: { attributes: [] },
          },
        ],
      });
      expect(updateAssetHandler).not.toHaveBeenCalled();
      expect(updateAssetWithLineage).not.toHaveBeenCalled();
    });

    it('should update name if provided in body', async () => {
      const mapId = 'test-id';
      const body = {
        name: 'TestMap',
        owner: '123e4567-e89b-12d3-a456-426614175000',
        description: 'Description Test',
        style_url: mockStyleUrl,
        map_image: mockB64Image,
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            name: 'layer1',
            configuration: { key: 'main' },
          },
        ],
        plots: [],
      };
      const mockMap = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          description: 'Description Test',
          owner: 'user-id-123',
          style_url: mockStyleUrl,
          map_image: mockB64Image,
          scope: MapScope.PRIVATE,
          layers: [
            {
              id: 'lay1',
              name: 'layer1',
              configuration: { key: 'lay1-key' },
            },
          ],
          plots: [],
          Municipalities: [],
        },
        update: vi.fn().mockResolvedValue(undefined),
        reload: vi.fn(),
      } as any;
      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: 'user-id-123',
          action: ActionType.UPDATE,
          fields: [],
        },
      } as any;
      const updatedMap = {
        description: 'Description Test',
        id: '123e4567-e89b-12d3-a456-426614174000',
        layers: [],
        map_image: mockB64Image,
        name: 'TestMap',
        owner: mockMap.dataValues.owner_id,
        plots: [],
        scope: mockMap.dataValues.scope_type,
        style_url: mockStyleUrl,
        municipalities: [],
        actions: {
          readOnly: false,
          reports: true,
        },
      };
      const relationAsset = [
        {
          relationName: 'style_url',
          relationType: 'USES',
        },
        {
          relationName: 'municipalities',
          relationType: 'USES',
        },
        {
          relationName: 'layers',
          relationType: 'USES',
        },
        {
          relationName: 'plots',
          relationType: 'USES',
        }
      ];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);
      mockMap.reload.mockResolvedValue(mockMap);
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetsData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);
      vi.spyOn({ getMapByIdService }, 'getMapByIdService').mockResolvedValue(
        updatedMap
      );
      vi.mocked(DataLayer.findAll).mockResolvedValue([
        { dataValues: { id: 'lay1' } },
      ] as any);
      vi.mocked(Plot.findAll).mockResolvedValue([
        { dataValues: { id: 'plot1' } },
      ] as any);
      vi.mocked(MapDatalayer.update).mockResolvedValue([0]);
      vi.mocked(MapDatalayer.create).mockResolvedValue(undefined);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue([] as any);
      vi.mocked(MapDatalayer.destroy).mockResolvedValue(0 as any);
      vi.mocked(MapPlot.update).mockResolvedValue([0]);
      vi.mocked(MapPlot.create).mockResolvedValue(undefined);

      const result = await updateMapService(
        mapId,
        body as any,
        'user-id-123',
        mockTransaction
      );

      const mockProcessedMapData = {
        description: 'Description Test',
        id: '123e4567-e89b-12d3-a456-426614174000',
        layers: [
          {
            id: 'lay1',
            configuration: { key: 'main' },
          },
        ],
        map_image: mockB64Image,
        name: 'TestMap',
        owner: mockMap.dataValues.owner_id,
        plots: [],
        scope: mockMap.dataValues.scope_type,
        style_url: mockStyleUrl,
        municipalities: [],
        actions: {
          readOnly: false,
          reports: true,
        },
      };

      expect(updateAssetHandler).toHaveBeenCalledWith(
        body,
        mapId,
        'user-id-123',
        mockProcessedMapData,
        relationAsset
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        mockAssetsData.assetId,
        mockAssetsData.assetChange,
        mockAssetsData.assetLineage,
        mockTransaction,
        mockAssetsData.name
      );
      expect(result).toEqual(updatedMap);
    });

    it('should throw a error', async () => {
      const mapId = 'test-id';
      const body = {
        name: 'TestMap',
        owner: '123e4567-e89b-12d3-a456-426614175000',
        description: 'Description Test',
        style_url: mockStyleUrl,
        map_image: mockB64Image,
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            name: 'layer1',
            configuration: { key: 'plot1-key' },
          },
        ],
        plots: [
          {
            id: 'plot1',
            name: 'plot',
            configuration: {},
          },
        ],
      };
      const mockMap = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          description: 'Description Test',
          owner_id: 'user-id-123',
          style_url: mockStyleUrl,
          map_image: mockB64Image,
          scope_type: MapScope.PRIVATE,
          DataLayers: [
            {
              dataValues: {
                id: 'lay1',
                name: 'layer1',
                configuration: { key: 'lay1-key' },
              },
            },
          ],
          Plots: [
            {
              dataValues: {
                id: 'plot1',
                name: 'plot',
                configuration: { key: 'plot1-key' },
              },
            },
          ],
        },
        update: vi.fn().mockRejectedValue(new Error('update failed')),
        reload: vi.fn(),
      } as any;
      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: 'user-id-123',
          action: ActionType.UPDATE,
          fields: [],
        },
      } as any;
      const updatedMap = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestMap',
        owner: 'user-id-123',
        description: 'Description Test',
        style_url: mockStyleUrl,
        map_image: mockB64Image,
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            name: 'layer1',
            configuration: { key: 'lay1-key' },
          },
        ],
        plots: [
          {
            id: 'plot1',
            name: 'plot',
            configuration: { key: 'plot1-key' },
          },
        ],
        municipalities: [],
        actions: {
          readOnly: false,
          reports: true,
        },
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetsData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);
      vi.spyOn({ getMapByIdService }, 'getMapByIdService').mockResolvedValue(
        updatedMap
      );
      vi.mocked(DataLayer.findAll).mockResolvedValue([
        { dataValues: { id: 'lay1' } },
      ] as any);
      vi.mocked(Plot.findAll).mockResolvedValue([
        { dataValues: { id: 'plot1' } },
      ] as any);
      vi.mocked(MapDatalayer.update).mockResolvedValue([0]);
      vi.mocked(MapDatalayer.create).mockResolvedValue(undefined);
      vi.mocked(MapPlot.update).mockResolvedValue([0]);
      vi.mocked(MapPlot.create).mockResolvedValue(undefined);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue([]);

      await expect(
        updateMapService(mapId, body as any, 'user-id-123', mockTransaction)
      ).rejects.toThrow('update failed');
    });

    it('should use new style_url when generating map image during update', async () => {
      const mapId = 'test-id';
      const oldStyleUrl = mockStyleUrl;
      const newStyleUrl = 'e6b05972-9b60-4f22-865c-2dccdb0475d1';
      const body = {
        name: 'TestMap',
        owner: '123e4567-e89b-12d3-a456-426614175000',
        description: 'Description Test',
        style_url: newStyleUrl,
        map_image: mockB64Image,
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            name: 'layer1',
            configuration: { key: 'main' },
          },
        ],
        plots: [],
        municipalities: [],
      };

      const mockMap = {
        dataValues: {
          id: mapId,
          name: 'OldTestMap',
          description: 'Old Description',
          owner_id: 'user-id-123',
          style_url: oldStyleUrl,
          map_image: mockB64Image,
          scope_type: MapScope.PRIVATE,
          Municipalities: [],
        },
        name: 'OldTestMap',
        Plots: [],
        update: vi.fn().mockResolvedValue(undefined),
        reload: vi.fn().mockImplementation(function (this: any) {
          this.dataValues.Municipalities = [];
          return Promise.resolve(this);
        }),
        setMunicipalities: vi.fn().mockResolvedValue(undefined),
      } as any;

      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: 'user-id-123',
          action: ActionType.UPDATE,
          fields: [],
        },
        assetLineage: [],
      } as any;

      const updatedMap = {
        id: mapId,
        name: 'TestMap',
        owner: 'user-id-123',
        description: 'Description Test',
        style_url: newStyleUrl,
        map_image: mockB64Image,
        scope: MapScope.PRIVATE,
        layers: [],
        plots: [],
        municipalities: [],
        actions: {
          readOnly: false,
          reports: true,
        },
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetsData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);
      vi.spyOn({ getMapByIdService }, 'getMapByIdService').mockResolvedValue(
        updatedMap
      );
      vi.mocked(DataLayer.findAll).mockResolvedValue([
        { dataValues: { id: 'lay1' } },
      ] as any);
      vi.mocked(MapDatalayer.update).mockResolvedValue([0]);
      vi.mocked(MapDatalayer.create).mockResolvedValue(undefined as any);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue([] as any);
      vi.mocked(MapDatalayer.destroy).mockResolvedValue(0 as any);
      vi.mocked(generateMapImage).mockResolvedValue(mockB64Image);

      await updateMapService(
        mapId,
        body as any,
        'user-id-123',
        mockTransaction
      );

      expect(generateMapImage).toHaveBeenCalledWith(
        expect.objectContaining({
          style_url: newStyleUrl,
        })
      );

      const generateImageCalls = vi.mocked(generateMapImage).mock.calls;
      expect(generateImageCalls[0][0].style_url).toBe(newStyleUrl);
      expect(generateImageCalls[0][0].style_url).not.toBe(oldStyleUrl);
    });

    it('should update map scope to RESTRICTED with restricted_read and restricted_write', async () => {
      const mapId = 'test-id';
      const body = {
        name: 'RestrictedTestMap',
        description: 'Restricted Description',
        style_url: mockStyleUrl,
        scope: MapScope.RESTRICTED,
        restricted_read: ['resource_access.tool1.roles.TECHNICIAN'],
        restricted_write: ['resource_access.tool1.roles.ADMIN'],
        layers: [],
        plots: [],
        municipalities: [],
      };

      const mockMap = {
        dataValues: {
          id: mapId,
          name: 'PublicMap',
          description: 'Public Description',
          owner_id: 'user-id-123',
          style_url: mockStyleUrl,
          map_image: mockB64Image,
          scope_type: MapScope.PUBLIC,
          Municipalities: [],
        },
        name: 'PublicMap',
        Plots: [],
        update: vi.fn().mockResolvedValue(undefined),
        reload: vi.fn().mockImplementation(function (this: any) {
          this.dataValues.Municipalities = [];
          return Promise.resolve(this);
        }),
        setMunicipalities: vi.fn().mockResolvedValue(undefined),
      } as any;

      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: 'user-id-123',
          action: ActionType.UPDATE,
          fields: [],
        },
        assetLineage: [],
      } as any;

      const updatedMap = {
        id: mapId,
        name: 'RestrictedTestMap',
        owner: 'user-id-123',
        description: 'Restricted Description',
        style_url: mockStyleUrl,
        map_image: mockB64Image,
        scope: MapScope.RESTRICTED,
        layers: [],
        plots: [],
        municipalities: [],
        actions: {
          readOnly: false,
          reports: true,
        },
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetsData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);
      vi.spyOn({ getMapByIdService }, 'getMapByIdService').mockResolvedValue(
        updatedMap
      );
      vi.mocked(generateMapImage).mockResolvedValue(mockB64Image);

      await updateMapService(
        mapId,
        body as any,
        'user-id-123',
        mockTransaction
      );

      expect(mockMap.update).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'RestrictedTestMap',
          scope_type: MapScope.RESTRICTED,
          restricted_read: ['resource_access.tool1.roles.TECHNICIAN'],
          restricted_write: ['resource_access.tool1.roles.ADMIN'],
        }),
        { transaction: mockTransaction }
      );
    });

    it('should clear restricted_read and restricted_write when changing from RESTRICTED to PUBLIC scope', async () => {
      const mapId = 'test-id';
      const body = {
        name: 'PublicTestMap',
        description: 'Public Description',
        style_url: mockStyleUrl,
        scope: MapScope.PUBLIC,
        layers: [],
        plots: [],
        municipalities: [],
      };

      const mockMap = {
        dataValues: {
          id: mapId,
          name: 'RestrictedMap',
          description: 'Restricted Description',
          owner_id: 'user-id-123',
          style_url: mockStyleUrl,
          map_image: mockB64Image,
          scope_type: MapScope.RESTRICTED,
          restricted_read: ['resource_access.tool1.roles.TECHNICIAN'],
          restricted_write: ['resource_access.tool1.roles.ADMIN'],
          Municipalities: [],
        },
        name: 'RestrictedMap',
        Plots: [],
        update: vi.fn().mockResolvedValue(undefined),
        reload: vi.fn().mockImplementation(function (this: any) {
          this.dataValues.Municipalities = [];
          return Promise.resolve(this);
        }),
        setMunicipalities: vi.fn().mockResolvedValue(undefined),
      } as any;

      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: 'user-id-123',
          action: ActionType.UPDATE,
          fields: [],
        },
        assetLineage: [],
      } as any;

      const updatedMap = {
        id: mapId,
        name: 'PublicTestMap',
        owner: 'user-id-123',
        description: 'Public Description',
        style_url: mockStyleUrl,
        map_image: mockB64Image,
        scope: MapScope.PUBLIC,
        layers: [],
        plots: [],
        municipalities: [],
        actions: {
          readOnly: false,
          reports: true,
        },
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetsData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);
      vi.spyOn({ getMapByIdService }, 'getMapByIdService').mockResolvedValue(
        updatedMap
      );
      vi.mocked(generateMapImage).mockResolvedValue(mockB64Image);

      await updateMapService(
        mapId,
        body as any,
        'user-id-123',
        mockTransaction
      );

      expect(mockMap.update).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'PublicTestMap',
          scope_type: MapScope.PUBLIC,
          restricted_read: undefined,
          restricted_write: undefined,
        }),
        { transaction: mockTransaction }
      );
    });

    it('should set restricted_read and restricted_write to undefined when scope is RESTRICTED but they are not provided', async () => {
      const mapId = 'test-id';
      const body = {
        name: 'RestrictedMap',
        scope: MapScope.RESTRICTED,
        layers: [],
        plots: [],
        municipalities: [],
      };

      const mockMap = {
        dataValues: {
          id: mapId,
          name: 'Map',
          owner_id: 'user-id-123',
          style_url: mockStyleUrl,
          scope_type: MapScope.PUBLIC,
          Municipalities: [],
        },
        Plots: [],
        update: vi.fn().mockResolvedValue(undefined),
        reload: vi.fn().mockImplementation(function (this: any) {
          this.dataValues.Municipalities = [];
          return Promise.resolve(this);
        }),
        setMunicipalities: vi.fn().mockResolvedValue(undefined),
      } as any;

      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: { user_id: 'user-id-123', action: ActionType.UPDATE, fields: [] },
        assetLineage: [],
      } as any;

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetsData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);
      vi.spyOn({ getMapByIdService }, 'getMapByIdService').mockResolvedValue({} as any);
      vi.mocked(generateMapImage).mockResolvedValue(mockB64Image);

      await updateMapService(mapId, body as any, 'user-id-123', mockTransaction);

      expect(mockMap.update).toHaveBeenCalled();
      const updateCall = vi.mocked(mockMap.update).mock.calls[0][0];
      expect(updateCall.restricted_read).toBe(undefined);
      expect(updateCall.restricted_write).toBe(undefined);
    });
  });

  describe('dissasociateMapPlotService', () => {
    it('should dissassociate a specific map and plot', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const plotId = 'plot-id-123';

      vi.mocked(MapPlot.destroy).mockResolvedValue(1);

      const { dissasociateMapPlotService } =
        await import('../../../src/services/map.service');

      await dissasociateMapPlotService(mapId, mockTransaction, plotId);

      expect(MapPlot.destroy).toHaveBeenCalledWith({
        where: {
          map_id: mapId,
          plot_id: plotId,
        },
        transaction: mockTransaction,
      });
    });

    it('should dissassociate all plots from a map when plotId is not provided', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';

      vi.mocked(MapPlot.destroy).mockResolvedValue(3);

      const { dissasociateMapPlotService } =
        await import('../../../src/services/map.service');

      await dissasociateMapPlotService(mapId, mockTransaction);

      expect(MapPlot.destroy).toHaveBeenCalledWith({
        where: {
          map_id: mapId,
        },
        transaction: mockTransaction,
      });
    });

    it('should throw error if mapId is missing', async () => {
      const plotId = 'plot-id-123';

      const { dissasociateMapPlotService } =
        await import('../../../src/services/map.service');

      await expect(
        dissasociateMapPlotService('', mockTransaction, plotId)
      ).rejects.toThrow('mapId is required');
    });
  });

  describe('dissasociateMapDataLayerService', () => {
    it('should dissassociate a specific map and data layer', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const dataLayerId = 'data-layer-id-123';

      vi.mocked(MapDatalayer.destroy).mockResolvedValue(1);

      const { dissasociateMapDataLayerService } =
        await import('../../../src/services/map.service');

      await dissasociateMapDataLayerService(
        mapId,
        mockTransaction,
        dataLayerId
      );

      expect(MapDatalayer.destroy).toHaveBeenCalledWith({
        where: {
          map_id: mapId,
          datalayer_id: dataLayerId,
        },
        transaction: mockTransaction,
      });
    });

    it('should dissassociate all data layers from a map when dataLayerId is not provided', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';

      vi.mocked(MapDatalayer.destroy).mockResolvedValue(2);

      const { dissasociateMapDataLayerService } =
        await import('../../../src/services/map.service');

      await dissasociateMapDataLayerService(mapId, mockTransaction);

      expect(MapDatalayer.destroy).toHaveBeenCalledWith({
        where: {
          map_id: mapId,
        },
        transaction: mockTransaction,
      });
    });

    it('should throw error if mapId is missing', async () => {
      const dataLayerId = 'data-layer-id-123';

      const { dissasociateMapDataLayerService } =
        await import('../../../src/services/map.service');

      await expect(
        dissasociateMapDataLayerService('', mockTransaction, dataLayerId)
      ).rejects.toThrow('mapId is required');
    });
  });

  describe('dissasociateMapMunicipalityService', () => {
    it('should dissassociate a specific municipality from a map', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const municipalityId = 'municipality-id-123';

      const mockMap = {
        removeMunicipality: vi.fn().mockResolvedValue(1),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { dissasociateMapMunicipalityService } =
        await import('../../../src/services/map.service');

      await dissasociateMapMunicipalityService(
        mapId,
        mockTransaction,
        municipalityId
      );

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(mockMap.removeMunicipality).toHaveBeenCalledWith(municipalityId, {
        transaction: mockTransaction,
      });
    });

    it('should dissassociate all municipalities from a map when municipalityId is not provided', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';

      const mockMap = {
        setMunicipalities: vi.fn().mockResolvedValue(3),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { dissasociateMapMunicipalityService } =
        await import('../../../src/services/map.service');

      await dissasociateMapMunicipalityService(mapId, mockTransaction);

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(mockMap.setMunicipalities).toHaveBeenCalledWith([], {
        transaction: mockTransaction,
      });
    });

    it('should throw error if mapId is missing', async () => {
      const municipalityId = 'municipality-id-123';

      const { dissasociateMapMunicipalityService } =
        await import('../../../src/services/map.service');

      await expect(
        dissasociateMapMunicipalityService('', mockTransaction, municipalityId)
      ).rejects.toThrow('mapId is required');
    });

    it('should throw error if map is not found', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const municipalityId = 'municipality-id-123';

      vi.mocked(Map.findByPk).mockResolvedValue(null);

      const { dissasociateMapMunicipalityService } =
        await import('../../../src/services/map.service');

      await expect(
        dissasociateMapMunicipalityService(
          mapId,
          mockTransaction,
          municipalityId
        )
      ).rejects.toThrow('Map not found');

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
    });
  });

  describe('checkMapDependenciesService', () => {
    it('should return map dependencies when mapId is valid and map exists', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const now = new Date();
      const mockDependencies = {
        Map: {
          id: mapId,
          name: 'Test Map',
          style_url: mockStyleUrl,
          created_at: now,
          updated_at: now,
          actions: 'disassociate' as const,
          Reports: [
            {
              id: 'report-1',
              name: 'Report 1',
              layers: [],
              plots: [],
              created_at: now,
              updated_at: now,
            },
          ],
          Plots: [
            {
              id: 'plot-1',
              name: 'Plot 1',
              plot_type: 'SCATTER',
              created_at: now,
              updated_at: now,
              actions: 'disassociate' as const,
            },
          ],
          Municipalities: [
            {
              id: 'municipality-1',
              name: 'Municipality 1',
              created_at: now,
              updated_at: now,
            },
          ],
        },
      } as any;

      const mockMap = {
        dataValues: {
          id: mapId,
          name: 'Test Map',
        },
      } as any;

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

      const { analyzeMapDependencies } =
        await import('../../../src/services/deleteDependencies/deleteMap.service');

      vi.mocked(analyzeMapDependencies).mockResolvedValue(mockDependencies);

      const {
        checkMapDependenciesService: checkMapDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      const result = await checkMapDependenciesServiceImported(mapId);

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(analyzeMapDependencies).toHaveBeenCalledWith(mapId);
      expect(result).toEqual(mockDependencies);
    });

    it('should return map dependencies with no dependencies', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const now = new Date();
      const mockDependencies = {
        Map: {
          id: mapId,
          name: 'Test Map',
          style_url: mockStyleUrl,
          created_at: now,
          updated_at: now,
          actions: 'remove' as const,
          Reports: [],
          Plots: [],
          Municipalities: [],
        },
      } as any;

      const mockMap = {
        dataValues: {
          id: mapId,
          name: 'Test Map',
        },
      } as any;

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

      const { analyzeMapDependencies } =
        await import('../../../src/services/deleteDependencies/deleteMap.service');

      vi.mocked(analyzeMapDependencies).mockResolvedValue(mockDependencies);

      const {
        checkMapDependenciesService: checkMapDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      const result = await checkMapDependenciesServiceImported(mapId);

      expect(result).toEqual(mockDependencies);
    });

    it('should throw error if mapId is missing', async () => {
      const {
        checkMapDependenciesService: checkMapDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      await expect(checkMapDependenciesServiceImported('')).rejects.toThrow(
        'mapId is required'
      );

      expect(Map.findByPk).not.toHaveBeenCalled();
    });

    it('should throw error if map is not found', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';

      vi.mocked(Map.findByPk).mockResolvedValue(null);

      const {
        checkMapDependenciesService: checkMapDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      await expect(checkMapDependenciesServiceImported(mapId)).rejects.toThrow(
        'Map not found'
      );

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
    });

    it('should throw error from analyzeMapDependencies if it fails', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';

      const mockMap = {
        dataValues: {
          id: mapId,
          name: 'Test Map',
        },
      } as any;

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

      const { analyzeMapDependencies } =
        await import('../../../src/services/deleteDependencies/deleteMap.service');

      vi.mocked(analyzeMapDependencies).mockRejectedValue(
        new Error('Analysis failed')
      );

      const {
        checkMapDependenciesService: checkMapDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      await expect(checkMapDependenciesServiceImported(mapId)).rejects.toThrow(
        'Analysis failed'
      );
    });
  });

  describe('checkMapLayerDependenciesService', () => {
    it('should return layer dependencies when found', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const layerKey = 'datalayer-123-circle';
      const layerId = 'datalayer-layer-123';

      const mockMap = {
        id: mapId,
        name: 'Test Map',
        created_at: '2026-01-19T16:12:11.295Z',
        updated_at: '2026-01-19T16:12:11.295Z',
        style_url: 'style-url-123',
        MapDatalayers: [
          {
            id: layerId,
            key: layerKey,
            datalayer_id: 'datalayer-123',
            configuration: { name: 'Test Layer' },
          },
        ],
        Reports: [
          {
            id: 'report-1',
            name: 'Report 1',
            layers: [layerId],
            plots: [],
            created_at: '2026-01-22T15:23:24.941Z',
            updated_at: '2026-01-22T15:26:16.136Z',
          },
        ],
        toJSON: vi.fn().mockReturnValue({
          id: mapId,
          name: 'Test Map',
          created_at: '2026-01-19T16:12:11.295Z',
          updated_at: '2026-01-19T16:12:11.295Z',
          style_url: 'style-url-123',
          MapDatalayers: [
            {
              id: layerId,
              key: layerKey,
              datalayer_id: 'datalayer-123',
              configuration: { name: 'Test Layer' },
            },
          ],
          Reports: [
            {
              id: 'report-1',
              name: 'Report 1',
              layers: [layerId],
              plots: [],
              created_at: '2026-01-22T15:23:24.941Z',
              updated_at: '2026-01-22T15:26:16.136Z',
            },
          ],
        }),
      } as any;

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

      const {
        checkMapLayerDependenciesService:
          checkMapLayerDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      const result = await checkMapLayerDependenciesServiceImported(
        mapId,
        layerId
      );

      // First call without options (validation)
      expect(Map.findByPk).toHaveBeenNthCalledWith(1, mapId);
      // Second call with full options
      expect(Map.findByPk).toHaveBeenNthCalledWith(2, mapId, {
        attributes: ['id', 'name', 'created_at', 'updated_at', 'style_url'],
        include: [
          {
            model: MapDatalayer,
            as: 'MapDatalayers',
            where: {
              id: layerId,
            },
            required: false,
          },
          {
            model: Report,
            as: 'Reports',
            attributes: [
              'id',
              'name',
              'layers',
              'plots',
              'created_at',
              'updated_at',
            ],
            required: false,
          },
        ],
      });
      expect(result).toBeDefined();
      expect(result?.Layer).toBeDefined();
      expect(result?.Layer.key).toBe(layerKey);
      expect(result?.Layer.Map.Reports).toHaveLength(1);
    });

    it('should throw error if mapId is missing', async () => {
      const {
        checkMapLayerDependenciesService:
          checkMapLayerDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      await expect(
        checkMapLayerDependenciesServiceImported('', 'layer-key')
      ).rejects.toThrow('mapId is required');
    });

    it('should throw error if map is not found', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const layerKey = 'datalayer-123-circle';

      vi.mocked(Map.findByPk).mockResolvedValue(null);

      const {
        checkMapLayerDependenciesService:
          checkMapLayerDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      await expect(
        checkMapLayerDependenciesServiceImported(mapId, layerKey)
      ).rejects.toThrow('Map not found');

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
    });

    it('should return null when no MapDatalayers are found', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const layerKey = 'datalayer-123-circle';

      const mockMap = {
        id: mapId,
        name: 'Test Map',
        created_at: '2026-01-19T16:12:11.295Z',
        updated_at: '2026-01-19T16:12:11.295Z',
        MapDatalayers: [],
        Reports: [],
        toJSON: vi.fn().mockReturnValue({
          id: mapId,
          name: 'Test Map',
          created_at: '2026-01-19T16:12:11.295Z',
          updated_at: '2026-01-19T16:12:11.295Z',
          MapDatalayers: [],
          Reports: [],
        }),
      } as any;

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

      const {
        checkMapLayerDependenciesService:
          checkMapLayerDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      const result = await checkMapLayerDependenciesServiceImported(
        mapId,
        layerKey
      );

      expect(result).toBeNull();
    });

    it('should filter MapDatalayers by correct key pattern', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const layerKey = 'datalayer-456-polygon';
      const layerId = 'datalayer-layer-456';

      const mockMap = {
        id: mapId,
        name: 'Test Map',
        created_at: '2026-01-19T16:12:11.295Z',
        updated_at: '2026-01-19T16:12:11.295Z',
        style_url: 'style-url-456',
        MapDatalayers: [
          {
            id: layerId,
            key: layerKey,
            datalayer_id: 'datalayer-456',
            configuration: { name: 'Test Layer' },
          },
        ],
        Reports: [],
        toJSON: vi.fn().mockReturnValue({
          id: mapId,
          name: 'Test Map',
          created_at: '2026-01-19T16:12:11.295Z',
          updated_at: '2026-01-19T16:12:11.295Z',
          style_url: 'style-url-456',
          MapDatalayers: [
            {
              id: layerId,
              key: layerKey,
              datalayer_id: 'datalayer-456',
              configuration: { name: 'Test Layer' },
            },
          ],
          Reports: [],
        }),
      } as any;

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

      const {
        checkMapLayerDependenciesService:
          checkMapLayerDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      await checkMapLayerDependenciesServiceImported(mapId, layerId);

      expect(Map.findByPk).toHaveBeenNthCalledWith(2, mapId, {
        attributes: ['id', 'name', 'created_at', 'updated_at', 'style_url'],
        include: [
          {
            model: MapDatalayer,
            as: 'MapDatalayers',
            where: {
              id: layerId,
            },
            required: false,
          },
          {
            model: Report,
            as: 'Reports',
            attributes: [
              'id',
              'name',
              'layers',
              'plots',
              'created_at',
              'updated_at',
            ],
            required: false,
          },
        ],
      });
    });
  });

  describe('checkMapPlotDependenciesService', () => {
    it('should return plot dependencies when found', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const plotId = 'plot-123-id';

      const mockMap = {
        id: mapId,
        name: 'Test Map',
        created_at: '2026-01-19T16:12:11.295Z',
        updated_at: '2026-01-19T16:12:11.295Z',
        style_url: 'style-url-123',
        Plots: [
          {
            id: plotId,
            name: 'Test Plot',
            plot_type: 'chart',
            data_layer_id: 'datalayer-123',
            created_at: '2026-01-19T16:12:11.295Z',
            updated_at: '2026-01-19T16:12:11.295Z',
          },
        ],
        Reports: [
          {
            id: 'report-1',
            name: 'Report 1',
            layers: [],
            plots: [plotId],
            created_at: '2026-01-22T15:23:24.941Z',
            updated_at: '2026-01-22T15:26:16.136Z',
          },
        ],
        toJSON: vi.fn().mockReturnValue({
          id: mapId,
          name: 'Test Map',
          created_at: '2026-01-19T16:12:11.295Z',
          updated_at: '2026-01-19T16:12:11.295Z',
          style_url: 'style-url-123',
          Plots: [
            {
              id: plotId,
              name: 'Test Plot',
              plot_type: 'chart',
              data_layer_id: 'datalayer-123',
              created_at: '2026-01-19T16:12:11.295Z',
              updated_at: '2026-01-19T16:12:11.295Z',
            },
          ],
          Reports: [
            {
              id: 'report-1',
              name: 'Report 1',
              layers: [],
              plots: [plotId],
              created_at: '2026-01-22T15:23:24.941Z',
              updated_at: '2026-01-22T15:26:16.136Z',
            },
          ],
        }),
      } as any;

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

      const {
        checkMapPlotDependenciesService:
          checkMapPlotDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      const result = await checkMapPlotDependenciesServiceImported(
        mapId,
        plotId
      );

      expect(Map.findByPk).toHaveBeenNthCalledWith(1, mapId);
      expect(Map.findByPk).toHaveBeenNthCalledWith(2, mapId, {
        attributes: ['id', 'name', 'created_at', 'updated_at', 'style_url'],
        include: [
          {
            model: Plot,
            as: 'Plots',
            attributes: [
              'id',
              'name',
              'plot_type',
              'data_layer_id',
              'created_at',
              'updated_at',
            ],
            through: { attributes: [] },
            where: {
              id: plotId,
            },
            required: false,
          },
          {
            model: Report,
            as: 'Reports',
            attributes: [
              'id',
              'name',
              'layers',
              'plots',
              'created_at',
              'updated_at',
            ],
            required: false,
          },
        ],
      });
      expect(result).toBeDefined();
      expect(result?.Plot).toBeDefined();
      expect(result?.Plot.id).toBe(plotId);
      expect(result?.Plot.Map.Reports).toHaveLength(1);
    });

    it('should throw error if mapId is missing', async () => {
      const {
        checkMapPlotDependenciesService:
          checkMapPlotDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      await expect(
        checkMapPlotDependenciesServiceImported('', 'plot-id')
      ).rejects.toThrow('mapId is required');
    });

    it('should throw error if plotId is missing', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';

      const {
        checkMapPlotDependenciesService:
          checkMapPlotDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      await expect(
        checkMapPlotDependenciesServiceImported(mapId, '')
      ).rejects.toThrow('plotId is required');
    });

    it('should throw error if map is not found', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const plotId = 'plot-123-id';

      vi.mocked(Map.findByPk).mockResolvedValue(null);

      const {
        checkMapPlotDependenciesService:
          checkMapPlotDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      await expect(
        checkMapPlotDependenciesServiceImported(mapId, plotId)
      ).rejects.toThrow('Map not found');

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
    });

    it('should return null when no Plots are found', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const plotId = 'plot-123-id';

      const mockMap = {
        id: mapId,
        name: 'Test Map',
        created_at: '2026-01-19T16:12:11.295Z',
        updated_at: '2026-01-19T16:12:11.295Z',
        style_url: 'style-url-123',
        Plots: [],
        Reports: [],
        toJSON: vi.fn().mockReturnValue({
          id: mapId,
          name: 'Test Map',
          created_at: '2026-01-19T16:12:11.295Z',
          updated_at: '2026-01-19T16:12:11.295Z',
          style_url: 'style-url-123',
          Plots: [],
          Reports: [],
        }),
      } as any;

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

      const {
        checkMapPlotDependenciesService:
          checkMapPlotDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      const result = await checkMapPlotDependenciesServiceImported(
        mapId,
        plotId
      );

      expect(result).toBeNull();
    });

    it('should filter reports by plot ID', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const plotId = 'plot-123-id';
      const otherPlotId = 'plot-456-id';

      const mockMap = {
        id: mapId,
        name: 'Test Map',
        created_at: '2026-01-19T16:12:11.295Z',
        updated_at: '2026-01-19T16:12:11.295Z',
        style_url: 'style-url-123',
        Plots: [
          {
            id: plotId,
            name: 'Test Plot',
            plot_type: 'chart',
            data_layer_id: 'datalayer-123',
            created_at: '2026-01-19T16:12:11.295Z',
            updated_at: '2026-01-19T16:12:11.295Z',
          },
        ],
        Reports: [
          {
            id: 'report-1',
            name: 'Report Using Target Plot',
            layers: [],
            plots: [plotId],
            created_at: '2026-01-22T15:23:24.941Z',
            updated_at: '2026-01-22T15:26:16.136Z',
          },
          {
            id: 'report-2',
            name: 'Report Using Other Plot',
            layers: [],
            plots: [otherPlotId],
            created_at: '2026-01-22T15:23:24.941Z',
            updated_at: '2026-01-22T15:26:16.136Z',
          },
          {
            id: 'report-3',
            name: 'Report Using Both Plots',
            layers: [],
            plots: [plotId, otherPlotId],
            created_at: '2026-01-22T15:23:24.941Z',
            updated_at: '2026-01-22T15:26:16.136Z',
          },
        ],
        toJSON: vi.fn().mockReturnValue({
          id: mapId,
          name: 'Test Map',
          created_at: '2026-01-19T16:12:11.295Z',
          updated_at: '2026-01-19T16:12:11.295Z',
          style_url: 'style-url-123',
          Plots: [
            {
              id: plotId,
              name: 'Test Plot',
              plot_type: 'chart',
              data_layer_id: 'datalayer-123',
              created_at: '2026-01-19T16:12:11.295Z',
              updated_at: '2026-01-19T16:12:11.295Z',
            },
          ],
          Reports: [
            {
              id: 'report-1',
              name: 'Report Using Target Plot',
              layers: [],
              plots: [plotId],
              created_at: '2026-01-22T15:23:24.941Z',
              updated_at: '2026-01-22T15:26:16.136Z',
            },
            {
              id: 'report-3',
              name: 'Report Using Both Plots',
              layers: [],
              plots: [plotId, otherPlotId],
              created_at: '2026-01-22T15:23:24.941Z',
              updated_at: '2026-01-22T15:26:16.136Z',
            },
          ],
        }),
      } as any;

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

      const {
        checkMapPlotDependenciesService:
          checkMapPlotDependenciesServiceImported,
      } = await import('../../../src/services/map.service');

      const result = await checkMapPlotDependenciesServiceImported(
        mapId,
        plotId
      );

      expect(result?.Plot.Map.Reports).toHaveLength(2);
      expect(result?.Plot.Map.Reports?.[0].id).toBe('report-1');
      expect(result?.Plot.Map.Reports?.[1].id).toBe('report-3');
    });
  });

  describe('syncMapReportLayers', () => {
    it('should remove invalid layer references from reports', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const validLayerId = 'layer-1';
      const invalidLayerId = 'layer-2';
      const transaction = {};

      const mockMapDatalayers = [
        {
          id: validLayerId,
          map_id: mapId,
          datalayer_id: 'datalayer-1',
          key: 'datalayer-1-circle',
        },
      ];

      const mockReport = {
        id: 'report-1',
        layers: [validLayerId, invalidLayerId],
        update: vi.fn().mockResolvedValue(true),
      };

      const mockMap = {
        Reports: [mockReport],
      };

      vi.mocked(MapDatalayer.findAll).mockResolvedValue(
        mockMapDatalayers as any
      );
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportLayers: syncMapReportLayersImported } =
        await import('../../../src/services/map.service');

      await syncMapReportLayersImported(mapId, transaction);

      expect(mockReport.update).toHaveBeenCalledWith(
        { layers: [validLayerId] },
        { transaction }
      );
    });

    it('should not update report if all layers are valid', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const validLayerId = 'layer-1';
      const transaction = {};

      const mockMapDatalayers = [
        {
          id: validLayerId,
          map_id: mapId,
          datalayer_id: 'datalayer-1',
          key: 'datalayer-1-circle',
        },
      ];

      const mockReport = {
        id: 'report-1',
        layers: [validLayerId],
        update: vi.fn(),
      };

      const mockMap = {
        Reports: [mockReport],
      };

      vi.mocked(MapDatalayer.findAll).mockResolvedValue(
        mockMapDatalayers as any
      );
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportLayers: syncMapReportLayersImported } =
        await import('../../../src/services/map.service');

      await syncMapReportLayersImported(mapId, transaction);

      expect(mockReport.update).not.toHaveBeenCalled();
    });

    it('should handle reports with no layers', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const transaction = {};

      const mockMapDatalayers = [
        {
          id: 'layer-1',
          map_id: mapId,
          datalayer_id: 'datalayer-1',
          key: 'datalayer-1-circle',
        },
      ];

      const mockReport = {
        id: 'report-1',
        layers: undefined,
        update: vi.fn(),
      };

      const mockMap = {
        Reports: [mockReport],
      };

      vi.mocked(MapDatalayer.findAll).mockResolvedValue(
        mockMapDatalayers as any
      );
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportLayers: syncMapReportLayersImported } =
        await import('../../../src/services/map.service');

      await syncMapReportLayersImported(mapId, transaction);

      expect(mockReport.update).not.toHaveBeenCalled();
    });

    it('should handle map with no reports', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const transaction = {};

      const mockMapDatalayers = [
        {
          id: 'layer-1',
          map_id: mapId,
          datalayer_id: 'datalayer-1',
          key: 'datalayer-1-circle',
        },
      ];

      const mockMap = {
        Reports: undefined,
      };

      vi.mocked(MapDatalayer.findAll).mockResolvedValue(
        mockMapDatalayers as any
      );
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportLayers: syncMapReportLayersImported } =
        await import('../../../src/services/map.service');

      await expect(
        syncMapReportLayersImported(mapId, transaction)
      ).resolves.not.toThrow();
    });

    it('should clear all layers from report if no datalayers remain', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const invalidLayerId = 'layer-1';
      const transaction = {};

      const mockMapDatalayers: any[] = [];

      const mockReport = {
        id: 'report-1',
        layers: [invalidLayerId],
        update: vi.fn().mockResolvedValue(true),
      };

      const mockMap = {
        Reports: [mockReport],
      };

      vi.mocked(MapDatalayer.findAll).mockResolvedValue(mockMapDatalayers);
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportLayers: syncMapReportLayersImported } =
        await import('../../../src/services/map.service');

      await syncMapReportLayersImported(mapId, transaction);

      expect(mockReport.update).toHaveBeenCalledWith(
        { layers: [], next_run: null },
        { transaction }
      );
    });

    it('should set next_run to null when layers become empty', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const validLayerId = 'layer-1';
      const invalidLayerId = 'layer-2';
      const transaction = {};

      const mockMapDatalayers = [
        {
          id: validLayerId,
          map_id: mapId,
          datalayer_id: 'datalayer-1',
          key: 'datalayer-1-circle',
        },
      ];

      const mockReport = {
        id: 'report-1',
        layers: [invalidLayerId],
        update: vi.fn().mockResolvedValue(true),
      };

      const mockMap = {
        Reports: [mockReport],
      };

      vi.mocked(MapDatalayer.findAll).mockResolvedValue(
        mockMapDatalayers as any
      );
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportLayers: syncMapReportLayersImported } =
        await import('../../../src/services/map.service');

      await syncMapReportLayersImported(mapId, transaction);

      expect(mockReport.update).toHaveBeenCalledWith(
        { layers: [], next_run: null },
        { transaction }
      );
    });
  });

  describe('syncMapReportPlots', () => {
    it('should remove invalid plot references from reports', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const validPlotId = 'plot-1';
      const invalidPlotId = 'plot-2';
      const transaction = {};

      const mockMapPlots = [
        {
          map_id: mapId,
          plot_id: validPlotId,
        },
      ];

      const mockReport = {
        id: 'report-1',
        plots: [validPlotId, invalidPlotId],
        update: vi.fn().mockResolvedValue(true),
      };

      const mockMap = {
        Reports: [mockReport],
      };

      vi.mocked(MapPlot.findAll).mockResolvedValue(mockMapPlots as any);
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportPlots: syncMapReportPlotsImported } =
        await import('../../../src/services/map.service');

      await syncMapReportPlotsImported(mapId, transaction);

      expect(mockReport.update).toHaveBeenCalledWith(
        { plots: [validPlotId] },
        { transaction }
      );
    });

    it('should not update report if all plots are valid', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const validPlotId = 'plot-1';
      const transaction = {};

      const mockMapPlots = [
        {
          map_id: mapId,
          plot_id: validPlotId,
        },
      ];

      const mockReport = {
        id: 'report-1',
        plots: [validPlotId],
        update: vi.fn(),
      };

      const mockMap = {
        Reports: [mockReport],
      };

      vi.mocked(MapPlot.findAll).mockResolvedValue(mockMapPlots as any);
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportPlots: syncMapReportPlotsImported } =
        await import('../../../src/services/map.service');

      await syncMapReportPlotsImported(mapId, transaction);

      expect(mockReport.update).not.toHaveBeenCalled();
    });

    it('should handle reports with no plots', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const transaction = {};

      const mockMapPlots = [
        {
          map_id: mapId,
          plot_id: 'plot-1',
        },
      ];

      const mockReport = {
        id: 'report-1',
        plots: undefined,
        update: vi.fn(),
      };

      const mockMap = {
        Reports: [mockReport],
      };

      vi.mocked(MapPlot.findAll).mockResolvedValue(mockMapPlots as any);
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportPlots: syncMapReportPlotsImported } =
        await import('../../../src/services/map.service');

      await syncMapReportPlotsImported(mapId, transaction);

      expect(mockReport.update).not.toHaveBeenCalled();
    });

    it('should handle map with no reports', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const transaction = {};

      const mockMapPlots = [
        {
          map_id: mapId,
          plot_id: 'plot-1',
        },
      ];

      const mockMap = {
        Reports: undefined,
      };

      vi.mocked(MapPlot.findAll).mockResolvedValue(mockMapPlots as any);
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportPlots: syncMapReportPlotsImported } =
        await import('../../../src/services/map.service');

      await expect(
        syncMapReportPlotsImported(mapId, transaction)
      ).resolves.not.toThrow();
    });

    it('should clear all plots from report if no plots remain in map', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const invalidPlotId = 'plot-1';
      const transaction = {};

      const mockMapPlots: any[] = [];

      const mockReport = {
        id: 'report-1',
        plots: [invalidPlotId],
        update: vi.fn().mockResolvedValue(true),
      };

      const mockMap = {
        Reports: [mockReport],
      };

      vi.mocked(MapPlot.findAll).mockResolvedValue(mockMapPlots);
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportPlots: syncMapReportPlotsImported } =
        await import('../../../src/services/map.service');

      await syncMapReportPlotsImported(mapId, transaction);

      expect(mockReport.update).toHaveBeenCalledWith(
        { plots: [], next_run: null },
        { transaction }
      );
    });

    it('should set next_run to null when plots become empty', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const validPlotId = 'plot-1';
      const invalidPlotId = 'plot-2';
      const transaction = {};

      const mockMapPlots = [
        {
          map_id: mapId,
          plot_id: validPlotId,
        },
      ];

      const mockReport = {
        id: 'report-1',
        plots: [invalidPlotId],
        update: vi.fn().mockResolvedValue(true),
      };

      const mockMap = {
        Reports: [mockReport],
      };

      vi.mocked(MapPlot.findAll).mockResolvedValue(mockMapPlots as any);
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportPlots: syncMapReportPlotsImported } =
        await import('../../../src/services/map.service');

      await syncMapReportPlotsImported(mapId, transaction);

      expect(mockReport.update).toHaveBeenCalledWith(
        { plots: [], next_run: null },
        { transaction }
      );
    });

    it('should throw error when map is not found', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const transaction = {};

      const mockMapPlots = [
        {
          map_id: mapId,
          plot_id: 'plot-1',
        },
      ];

      vi.mocked(MapPlot.findAll).mockResolvedValue(mockMapPlots as any);
      vi.mocked(Map.findByPk).mockResolvedValue(null);

      const { syncMapReportPlots: syncMapReportPlotsImported } =
        await import('../../../src/services/map.service');

      await expect(
        syncMapReportPlotsImported(mapId, transaction)
      ).rejects.toThrow(`Map with id ${mapId} not found`);
    });

    it('should handle multiple reports with plots', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const validPlotId1 = 'plot-1';
      const validPlotId2 = 'plot-2';
      const invalidPlotId = 'plot-3';
      const transaction = {};

      const mockMapPlots = [
        {
          map_id: mapId,
          plot_id: validPlotId1,
        },
        {
          map_id: mapId,
          plot_id: validPlotId2,
        },
      ];

      const mockReport1 = {
        id: 'report-1',
        plots: [validPlotId1, invalidPlotId],
        update: vi.fn().mockResolvedValue(true),
      };

      const mockReport2 = {
        id: 'report-2',
        plots: [validPlotId2],
        update: vi.fn(),
      };

      const mockMap = {
        Reports: [mockReport1, mockReport2],
      };

      vi.mocked(MapPlot.findAll).mockResolvedValue(mockMapPlots as any);
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportPlots: syncMapReportPlotsImported } =
        await import('../../../src/services/map.service');

      await syncMapReportPlotsImported(mapId, transaction);

      expect(mockReport1.update).toHaveBeenCalledWith(
        { plots: [validPlotId1] },
        { transaction }
      );
      expect(mockReport2.update).not.toHaveBeenCalled();
    });

    it('should handle reports with empty plots array', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const transaction = {};

      const mockMapPlots = [
        {
          map_id: mapId,
          plot_id: 'plot-1',
        },
      ];

      const mockReport = {
        id: 'report-1',
        plots: [],
        update: vi.fn(),
      };

      const mockMap = {
        Reports: [mockReport],
      };

      vi.mocked(MapPlot.findAll).mockResolvedValue(mockMapPlots as any);
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportPlots: syncMapReportPlotsImported } =
        await import('../../../src/services/map.service');

      await syncMapReportPlotsImported(mapId, transaction);

      expect(mockReport.update).not.toHaveBeenCalled();
    });

    it('should handle reports with non-array plots', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const transaction = {};

      const mockMapPlots = [
        {
          map_id: mapId,
          plot_id: 'plot-1',
        },
      ];

      const mockReport = {
        id: 'report-1',
        plots: 'not-an-array' as any,
        update: vi.fn(),
      };

      const mockMap = {
        Reports: [mockReport],
      };

      vi.mocked(MapPlot.findAll).mockResolvedValue(mockMapPlots as any);
      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      const { syncMapReportPlots: syncMapReportPlotsImported } =
        await import('../../../src/services/map.service');

      await syncMapReportPlotsImported(mapId, transaction);

      expect(mockReport.update).not.toHaveBeenCalled();
    });
  });

  describe('validateAndSetMunicipalities', () => {
    const mockTransaction = { commit: vi.fn(), rollback: vi.fn() };

    it('should return early when municipalities array is empty', async () => {
      const mockMap = { setMunicipalities: vi.fn() } as any;

      await validateAndSetMunicipalities(mockMap, [], mockTransaction);

      expect(Municipality.findAll).not.toHaveBeenCalled();
      expect(mockMap.setMunicipalities).not.toHaveBeenCalled();
    });

    it('should set municipalities when all IDs are valid', async () => {
      const mockMap = { setMunicipalities: vi.fn() } as any;
      const mockMunicipalities = [
        { dataValues: { id: 'mun1' } },
        { dataValues: { id: 'mun2' } },
      ];

      vi.mocked(Municipality.findAll).mockResolvedValue(
        mockMunicipalities as any
      );

      await validateAndSetMunicipalities(
        mockMap,
        ['mun1', 'mun2'],
        mockTransaction
      );

      expect(Municipality.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['mun1', 'mun2'] } },
        transaction: mockTransaction,
      });
      expect(mockMap.setMunicipalities).toHaveBeenCalledWith(
        mockMunicipalities,
        { transaction: mockTransaction }
      );
    });

    it('should throw error when some municipality IDs are invalid', async () => {
      const mockMap = { setMunicipalities: vi.fn() } as any;
      vi.mocked(Municipality.findAll).mockResolvedValue([
        { dataValues: { id: 'mun1' } },
      ] as any);

      await expect(
        validateAndSetMunicipalities(
          mockMap,
          ['mun1', 'mun-invalid'],
          mockTransaction
        )
      ).rejects.toThrow('Municipalities not found');

      expect(mockMap.setMunicipalities).not.toHaveBeenCalled();
    });

    it('should throw error when no municipality IDs are found', async () => {
      const mockMap = { setMunicipalities: vi.fn() } as any;
      vi.mocked(Municipality.findAll).mockResolvedValue([]);

      await expect(
        validateAndSetMunicipalities(mockMap, ['mun1'], mockTransaction)
      ).rejects.toThrow('Municipalities not found');
    });

    it('should trim municipality IDs before querying', async () => {
      const mockMap = { setMunicipalities: vi.fn() } as any;
      const mockMunicipalities = [{ dataValues: { id: 'mun1' } }];
      vi.mocked(Municipality.findAll).mockResolvedValue(
        mockMunicipalities as any
      );

      await validateAndSetMunicipalities(
        mockMap,
        ['  mun1  '],
        mockTransaction
      );

      expect(Municipality.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['mun1'] } },
        transaction: mockTransaction,
      });
    });
  });

  describe('validateAndCreateMapLayers', () => {
    const mockTransaction = { commit: vi.fn(), rollback: vi.fn() };
    const mapId = '123e4567-e89b-12d3-a456-426614174000';

    it('should return early when layers array is empty', async () => {
      const mockMap = { dataValues: { id: mapId } } as any;

      await validateAndCreateMapLayers(mockMap, [], mockTransaction);

      expect(DataLayer.findAll).not.toHaveBeenCalled();
      expect(MapDatalayer.bulkCreate).not.toHaveBeenCalled();
    });

    it('should create map datalayers when all layer IDs are valid', async () => {
      const mockMap = { dataValues: { id: mapId } } as any;
      const layers = [
        { id: 'lay1', configuration: { key: 'lay1-key', color: 'red' } },
        { id: 'lay2', configuration: { key: 'lay2-key', color: 'blue' } },
      ];
      const mockDataLayers = [
        { dataValues: { id: 'lay1' } },
        { dataValues: { id: 'lay2' } },
      ];

      vi.mocked(DataLayer.findAll).mockResolvedValue(mockDataLayers as any);
      vi.mocked(MapDatalayer.bulkCreate).mockResolvedValue([]);

      await validateAndCreateMapLayers(mockMap, layers, mockTransaction);

      expect(DataLayer.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['lay1', 'lay2'] } },
        transaction: mockTransaction,
      });
      expect(MapDatalayer.bulkCreate).toHaveBeenCalledWith(
        [
          {
            map_id: mapId,
            datalayer_id: 'lay1',
            key: 'lay1-key',
            configuration: { key: 'lay1-key', color: 'red' },
          },
          {
            map_id: mapId,
            datalayer_id: 'lay2',
            key: 'lay2-key',
            configuration: { key: 'lay2-key', color: 'blue' },
          },
        ],
        { transaction: mockTransaction }
      );
    });

    it('should throw error when some layer IDs are invalid', async () => {
      const mockMap = { dataValues: { id: mapId } } as any;
      const layers = [
        { id: 'lay1', configuration: { key: 'lay1-key' } },
        { id: 'lay-invalid', configuration: { key: 'invalid-key' } },
      ];

      vi.mocked(DataLayer.findAll).mockResolvedValue([
        { dataValues: { id: 'lay1' } },
      ] as any);

      await expect(
        validateAndCreateMapLayers(mockMap, layers, mockTransaction)
      ).rejects.toThrow('Layers not found');

      expect(MapDatalayer.bulkCreate).not.toHaveBeenCalled();
    });

    it('should throw error when no layer IDs are found', async () => {
      const mockMap = { dataValues: { id: mapId } } as any;
      const layers = [{ id: 'lay1', configuration: { key: 'lay1-key' } }];

      vi.mocked(DataLayer.findAll).mockResolvedValue([]);

      await expect(
        validateAndCreateMapLayers(mockMap, layers, mockTransaction)
      ).rejects.toThrow('Layers not found');
    });

    it('should trim layer IDs before querying', async () => {
      const mockMap = { dataValues: { id: mapId } } as any;
      const layers = [{ id: '  lay1  ', configuration: { key: 'lay1-key' } }];
      vi.mocked(DataLayer.findAll).mockResolvedValue([
        { dataValues: { id: 'lay1' } },
      ] as any);
      vi.mocked(MapDatalayer.bulkCreate).mockResolvedValue([]);

      await validateAndCreateMapLayers(mockMap, layers, mockTransaction);

      expect(DataLayer.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['lay1'] } },
        transaction: mockTransaction,
      });
      expect(MapDatalayer.bulkCreate).toHaveBeenCalledWith(
        [
          {
            map_id: mapId,
            datalayer_id: 'lay1',
            key: 'lay1-key',
            configuration: { key: 'lay1-key' },
          },
        ],
        { transaction: mockTransaction }
      );
    });
  });

  describe('validateAndCreateMapPlots', () => {
    const mockTransaction = { commit: vi.fn(), rollback: vi.fn() };
    const mapId = '123e4567-e89b-12d3-a456-426614174000';

    it('should return early when plots array is empty', async () => {
      const mockMap = { id: mapId } as any;

      await validateAndCreateMapPlots(mockMap, [], mockTransaction);

      expect(Plot.findAll).not.toHaveBeenCalled();
      expect(MapPlot.bulkCreate).not.toHaveBeenCalled();
    });

    it('should create map plots when all plot IDs are valid', async () => {
      const mockMap = { id: mapId } as any;
      const plots = [
        { id: 'plot1', configuration: { key: 'plot1-key', visible: 'true' } },
        { id: 'plot2', configuration: { key: 'plot2-key', visible: 'false' } },
      ];
      const mockPlots = [
        { dataValues: { id: 'plot1' } },
        { dataValues: { id: 'plot2' } },
      ];

      vi.mocked(Plot.findAll).mockResolvedValue(mockPlots as any);
      vi.mocked(MapPlot.bulkCreate).mockResolvedValue([]);

      await validateAndCreateMapPlots(mockMap, plots, mockTransaction);

      expect(Plot.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['plot1', 'plot2'] } },
        transaction: mockTransaction,
      });
      expect(MapPlot.bulkCreate).toHaveBeenCalledWith(
        [
          {
            map_id: mapId,
            plot_id: 'plot1',
            configuration: { key: 'plot1-key', visible: 'true' },
          },
          {
            map_id: mapId,
            plot_id: 'plot2',
            configuration: { key: 'plot2-key', visible: 'false' },
          },
        ],
        { transaction: mockTransaction }
      );
    });

    it('should throw error when some plot IDs are invalid', async () => {
      const mockMap = { id: mapId } as any;
      const plots = [
        { id: 'plot1', configuration: { key: 'plot1-key' } },
        { id: 'plot-invalid', configuration: { key: 'invalid-key' } },
      ];

      vi.mocked(Plot.findAll).mockResolvedValue([
        { dataValues: { id: 'plot1' } },
      ] as any);

      await expect(
        validateAndCreateMapPlots(mockMap, plots, mockTransaction)
      ).rejects.toThrow('Plots not found');

      expect(MapPlot.bulkCreate).not.toHaveBeenCalled();
    });

    it('should throw error when no plot IDs are found', async () => {
      const mockMap = { id: mapId } as any;
      const plots = [{ id: 'plot1', configuration: { key: 'plot1-key' } }];

      vi.mocked(Plot.findAll).mockResolvedValue([]);

      await expect(
        validateAndCreateMapPlots(mockMap, plots, mockTransaction)
      ).rejects.toThrow('Plots not found');
    });

    it('should trim plot IDs before querying', async () => {
      const mockMap = { id: mapId } as any;
      const plots = [{ id: '  plot1  ', configuration: { key: 'plot1-key' } }];
      vi.mocked(Plot.findAll).mockResolvedValue([
        { dataValues: { id: 'plot1' } },
      ] as any);
      vi.mocked(MapPlot.bulkCreate).mockResolvedValue([]);

      await validateAndCreateMapPlots(mockMap, plots, mockTransaction);

      expect(Plot.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['plot1'] } },
        transaction: mockTransaction,
      });
      expect(MapPlot.bulkCreate).toHaveBeenCalledWith(
        [
          {
            map_id: mapId,
            plot_id: 'plot1',
            configuration: { key: 'plot1-key' },
          },
        ],
        { transaction: mockTransaction }
      );
    });
  });

  describe('hasReportsActions', () => {
    it('should return false when user has no roles and no public reports exist', async () => {
      const mapId = 'map-123';
      const userRoles: string[] = [];

      vi.mocked(Report.findOne).mockResolvedValue(null);

      const result = await hasReportsActions(mapId, userRoles);

      expect(result).toBe(false);
      expect(Report.findOne).toHaveBeenCalledWith({
        where: { map_id: mapId, scope: MapScope.PUBLIC },
        attributes: ['id'],
        raw: true,
      });
    });

    it('should return true when user has no roles but public reports exist', async () => {
      const mapId = 'map-456';
      const userRoles: string[] = [];

      vi.mocked(Report.findOne).mockResolvedValue({ id: 'report-1' } as any);

      const result = await hasReportsActions(mapId, userRoles);

      expect(result).toBe(true);
      expect(Report.findOne).toHaveBeenCalledWith({
        where: { map_id: mapId, scope: MapScope.PUBLIC },
        attributes: ['id'],
        raw: true,
      });
    });

    it('should return true when user has Technician role', async () => {
      const mapId = 'map-789';
      const userRoles = [Roles.TECHNICIAN];

      vi.mocked(Report.findOne).mockClear();

      const result = await hasReportsActions(mapId, userRoles);

      expect(result).toBe(true);
      expect(Report.findOne).not.toHaveBeenCalled();
    });

    it('should return true when user has Admin role', async () => {
      const mapId = 'map-abc';
      const userRoles = [Roles.ADMIN];

      vi.mocked(Report.findOne).mockClear();

      const result = await hasReportsActions(mapId, userRoles);

      expect(result).toBe(true);
      expect(Report.findOne).not.toHaveBeenCalled();
    });
  });
});
