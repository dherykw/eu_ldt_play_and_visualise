// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { randomBytes } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    checkMapDependencies,
    checkMapLayerDependencies,
    checkMapPlotDependencies,
    createMap,
    deleteMap,
    exportMapData,
    exportMapImage,
    getInstanceFile,
    getMapById,
    getMapByName,
    listMaps,
    updateMap,
} from '../../../src/controllers/map.controller';
import { Map } from '../../../src/models/map.model';
import { authProvider } from '../../../src/providers/provider-resolver';
import { getInstanceByIdService } from '../../../src/services/instance.service';
import {
    checkMapDependenciesService,
    checkMapLayerDependenciesService,
    checkMapPlotDependenciesService,
    createMapService,
    deleteMapService,
    getMapByIdService,
    getMapByNameService,
    listMapsService,
    updateMapService,
} from '../../../src/services/map.service';
import {
    exportMapAsData,
    exportMapAsImage,
} from '../../../src/services/mapExport.service';
import { ExportParams } from '../../../src/types/export.type';
import { MapBody, MapParams, MapScope } from '../../../src/types/map.types';
import { GeoJSONFeatureCollection } from '../../../src/utils/apiResponseTransformer/commonGeoJsonUtils';
import { MapResponse } from '../../../src/utils/maps.mapper';

const VALID_MAP_IMAGE_BASE64 =
  'data:image/jpeg;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

vi.mock('../../../src/services/map.service', () => ({
  createMapService: vi.fn(),
  deleteMapService: vi.fn(),
  getMapByIdService: vi.fn(),
  getMapByNameService: vi.fn(),
  listMapsService: vi.fn(),
  updateMapService: vi.fn(),
  checkMapDependenciesService: vi.fn(),
  checkMapLayerDependenciesService: vi.fn(),
  checkMapPlotDependenciesService: vi.fn(),
}));

vi.mock('../../../src/services/instance.service', () => ({
  getInstanceByIdService: vi.fn(),
}));

vi.mock('../../../src/services/mapExport.service', () => ({
  exportMapAsImage: vi.fn(),
  exportMapAsData: vi.fn(),
}));

vi.mock('../../../src/models/map.model', () => ({
  Map: {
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

vi.mock('../../../src/providers/provider-resolver', () => ({
  authProvider: {
    getUserInfo: vi.fn(),
  },
}));

describe('map.controller', () => {
  let mockReply: FastifyReply;
  let mockRequest: Partial<FastifyRequest> & {
    raw: { context: Record<string, any> };
  };
  let mockTransaction: {
    commit: () => Promise<void>;
    rollback: () => Promise<void>;
    afterCommit: (fn: Function) => void;
    LOCK: any;
  };

  const fakeToken = randomBytes(16).toString('hex');

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: '123e4567-e89b-12d3-a456-426614175000' },
    });

    mockRequest = {
      raw: {
        context: {},
      } as any,
    };

    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
      code: vi.fn().mockReturnThis(),
      header: vi.fn().mockReturnThis(),
    } as unknown as FastifyReply;

    mockTransaction = {
      commit: vi.fn().mockResolvedValue(undefined),
      rollback: vi.fn().mockResolvedValue(undefined),
      afterCommit: vi.fn(),
      LOCK: {},
    };
    vi.mocked(Map.sequelize!.transaction).mockResolvedValue(mockTransaction);
  });

  describe('createMap', () => {
    it('should create a map and return 201', async () => {
      const mockBody: MapBody = {
        name: 'TestMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            configuration: {
              key: '1',
            },
          },
        ],
        plots: [
          {
            id: 'plot1',
            configuration: {
              key: '2',
            },
          },
        ],
        municipalities: [],
      };
      const mockResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        owner: '123e4567-e89b-12d3-a456-426614175000',
        name: 'TestMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        map_image: VALID_MAP_IMAGE_BASE64,
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            name: 'layer1',
            configuration: { key: 'key1' },
          },
        ],
        plots: [
          {
            id: 'plot1',
            name: 'plot',
            configuration: { key: 'key2' },
          },
        ],
        municipalities: [],
      };

      (mockRequest as any).body = mockBody;
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(createMapService).mockResolvedValue(mockResponse);

      await createMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('createMap');
      expect(createMapService).toHaveBeenCalledWith(
        mockBody,
        '123e4567-e89b-12d3-a456-426614175000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(201);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 400 for invalid body', async () => {
      (mockRequest as any).cookies = { access_token: fakeToken };

      await createMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('createMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating map',
        details: 'Body and UserId are required',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      const mockBody: MapBody = {
        name: 'TestMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            configuration: {
              key: '1',
            },
          },
        ],
        plots: [
          {
            id: 'plot1',
            configuration: {
              key: '2',
            },
          },
        ],
        municipalities: [],
      };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(createMapService).mockRejectedValue(
        new Error('Database error')
      );

      await createMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('createMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating map',
      });
    });

    it('should return 500 for "Body and UserId are required" error from service', async () => {
      const mockBody: MapBody = {
        name: 'TestMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [],
        plots: [],
        municipalities: [],
      };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(createMapService).mockRejectedValue(
        new Error('Body and UserId are required')
      );

      await createMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('createMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating map',
        details: 'A required field is missing',
      });
    });

    it('should return 500 for unknown errors', async () => {
      const mockBody: MapBody = {
        name: 'TestMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [],
        plots: [],
        municipalities: [],
      };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(createMapService).mockRejectedValue('Something unexpected');

      await createMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('createMap');
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating map',
      });
    });

    it('should return 400 for "not found" error from service', async () => {
      const mockBody: MapBody = {
        name: 'TestMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [],
        plots: [],
        municipalities: [],
      };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(createMapService).mockRejectedValue(
        new Error('Layers not found')
      );

      await createMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('createMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating map',
        details: 'The requested resource was not found',
      });
    });

    it('should return 409 for "already exists" error from service', async () => {
      const mockBody: MapBody = {
        name: 'TestMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [],
        plots: [],
        municipalities: [],
      };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(createMapService).mockRejectedValue(
        new Error('Map already exists')
      );

      await createMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('createMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(409);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating map',
        details: 'A map with this name already exists',
      });
    });
  });

  describe('listMaps', () => {
    it('should list maps and return 200', async () => {
      const mockResponse = [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          owner: '123e4567-e89b-12d3-a456-426614175000',
          description: 'Description Test',
          style_url: 'http://example.com/style.json',
          map_image: 'http://example.com/image.png',
          scope: MapScope.PRIVATE,
          layers: [
            {
              id: 'lay1',
              name: 'layer1',
              configuration: { key: 'key1' },
            },
          ],
          plots: [
            {
              id: 'plot1',
              name: 'plot',
              configuration: { key: 'key2' },
            },
          ],
          municipalities: [],
        },
      ];
      (mockRequest as any).query = {};
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(listMapsService).mockResolvedValue(mockResponse);

      await listMaps(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('listMaps');
      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(listMapsService).toHaveBeenCalledWith(
        [],
        '123e4567-e89b-12d3-a456-426614175000',
        undefined,
        undefined,
        false
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should list maps with valid filters and return 200', async () => {
      const mockResponse = [
        {
          id: '123e4567-e89b-12d3-a456-426614174001',
          name: 'FilteredMap',
          owner: '123e4567-e89b-12d3-a456-426614175000',
          description: 'Description Filtered',
          style_url: 'http://example.com/style.json',
          map_image: 'http://example.com/image.png',
          scope: MapScope.PUBLIC,
          layers: [],
          plots: [],
          municipalities: [],
        },
      ];
      const mockFilters = [{ field: 'name', op: 'eq', value: 'FilteredMap' }];
      (mockRequest as any).query = {
        filters: JSON.stringify(mockFilters),
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(listMapsService).mockResolvedValue(mockResponse);

      await listMaps(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('listMaps');
      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(listMapsService).toHaveBeenCalledWith(
        mockFilters,
        '123e4567-e89b-12d3-a456-426614175000',
        undefined,
        undefined,
        false
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 500 if authProvider.getUserInfo throws an error', async () => {
      (mockRequest as any).query = {};
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(authProvider.getUserInfo).mockRejectedValue(
        new Error('Auth error')
      );

      await listMaps(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('listMaps');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(listMapsService).not.toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching maps',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      (mockRequest as any).query = {};
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(listMapsService).mockRejectedValue(new Error('Database error'));

      await listMaps(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('listMaps');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(listMapsService).toHaveBeenCalledWith(
        [],
        '123e4567-e89b-12d3-a456-426614175000',
        undefined,
        undefined,
        false
      );
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching maps',
      });
    });

    it('should return 400 if filters query is not valid JSON', async () => {
      (mockRequest as any).query = {
        filters: 'not-a-valid-json',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      await listMaps(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('listMaps');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(authProvider.getUserInfo).not.toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching maps',
        details: 'Invalid filters format',
      });
    });

    it('should return 401 if userId is missing from authProvider', async () => {
      (mockRequest as any).query = {};
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: undefined },
      });

      await listMaps(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('listMaps');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(listMapsService).not.toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(401);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching maps',
        details: 'UserId is required',
      });
    });

    it('should return paginated maps when page and pageSize are provided', async () => {
      const mockMaps = [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          owner: '123e4567-e89b-12d3-a456-426614175000',
          description: 'Description Test',
          style_url: 'http://example.com/style.json',
          map_image: 'http://example.com/image.png',
          scope: MapScope.PRIVATE,
          layers: [],
          plots: [],
          municipalities: [],
        },
      ];

      (mockRequest as any).query = { page: '1', pageSize: '10' };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(listMapsService).mockResolvedValue({
        maps: mockMaps,
        total: 1,
        page: 1,
        pageSize: 10,
      } as any);

      await listMaps(mockRequest as any, mockReply);

      expect(listMapsService).toHaveBeenCalledWith(
        [],
        '123e4567-e89b-12d3-a456-426614175000',
        1,
        10,
        false
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        data: mockMaps,
        pagination: {
          total: 1,
          page: 1,
          pageSize: 10,
          totalPages: 1,
        },
      });
    });

    it('should list maps with select=true and return 200', async () => {
      const mockResponse = [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          owner: '123e4567-e89b-12d3-a456-426614175000',
          description: 'Description Test',
          style_url: 'http://example.com/style.json',
          map_image: 'http://example.com/image.png',
          scope: MapScope.PRIVATE,
          layers: [],
          plots: [],
          municipalities: [],
        },
      ];
      (mockRequest as any).query = { select: 'true' };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(listMapsService).mockResolvedValue(mockResponse);

      await listMaps(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('listMaps');
      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(listMapsService).toHaveBeenCalledWith(
        [],
        '123e4567-e89b-12d3-a456-426614175000',
        undefined,
        undefined,
        true
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });
  });

  describe('getMapById', () => {
    it('should get a map by ID and return 200', async () => {
      const mockResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestMap',
        owner: '123e4567-e89b-12d3-a456-426614175000',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        map_image: 'http://example.com/image.png',
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            name: 'layer1',
            configuration: { key: 'key1' },
          },
        ],
        plots: [
          {
            id: 'plot1',
            name: 'plot',
            configuration: { key: 'key2' },
          },
        ],
        municipalities: [],
      };
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(getMapByIdService).mockResolvedValue(mockResponse);

      await getMapById(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getMapById');
      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(getMapByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 400 if mapId is missing', async () => {
      (mockRequest as any).params = {} as MapParams;

      await getMapById(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getMapById');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map by Id',
        details: 'MapId is required',
      });
      expect(getMapByIdService).not.toHaveBeenCalled();
    });

    it('should return 400 if mapId is empty', async () => {
      (mockRequest as any).params = { mapId: '' };

      await getMapById(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getMapById');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map by Id',
        details: 'MapId is required',
      });
      expect(getMapByIdService).not.toHaveBeenCalled();
    });

    it('should return 400 if map is not found', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(getMapByIdService).mockRejectedValue(
        new Error('Map not found')
      );

      await getMapById(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getMapById');
      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(getMapByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map by Id',
        details: 'The requested resource was not found',
      });
    });
    it('should return 500 for unexpected errors', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(getMapByIdService).mockRejectedValue(
        new Error('Database error')
      );

      await getMapById(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getMapById');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(getMapByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map by Id',
      });
    });

    it('should return 400 for "MapId is required" error from service', async () => {
      (mockRequest as any).params = { mapId: 'some-id' };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(getMapByIdService).mockRejectedValue(
        new Error('MapId is required')
      );

      await getMapById(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getMapById');
      expect(authProvider.getUserInfo).not.toHaveBeenCalledWith(fakeToken);
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map by Id',
        details: 'MapId is required',
      });
    });

    it('should return 400 for unknown errors', async () => {
      (mockRequest as any).params = { mapId: 'some-id' };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(getMapByIdService).mockRejectedValue('Something unexpected');

      await getMapById(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getMapById');
      expect(authProvider.getUserInfo).not.toHaveBeenCalledWith(fakeToken);
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map by Id',
        details: 'MapId is required',
      });
    });

    it('should return 403 if map is private and user is not the owner', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(getMapByIdService).mockRejectedValue(
        new Error('Forbidden access to private map')
      );

      await getMapById(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getMapById');
      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(getMapByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(403);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map by Id',
        details: 'You do not have permission to access this map',
      });
    });
  });

  describe('deleteMap', () => {
    it('should delete a map and return 204', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(deleteMapService).mockResolvedValue(true);

      await deleteMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('deleteMap');
      expect(deleteMapService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        '123e4567-e89b-12d3-a456-426614175000',
        expect.any(Object)
      );
      expect(mockReply.status).toHaveBeenCalledWith(204);
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return 403 if user is not the owner of a private map', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'not-the-owner-id' },
      });
      vi.mocked(deleteMapService).mockRejectedValue(
        new Error('Forbidden access to private map')
      );

      await deleteMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('deleteMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(deleteMapService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        'not-the-owner-id',
        expect.any(Object)
      );
      expect(mockReply.status).toHaveBeenCalledWith(403);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting map',
        details: 'You do not have permission to access this map',
      });
    });

    it('should return 400 if map is not found', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(deleteMapService).mockRejectedValue(
        new Error('map not found')
      );

      await deleteMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('deleteMap');
      expect(deleteMapService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        '123e4567-e89b-12d3-a456-426614175000',
        expect.any(Object)
      );
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting map',
        details: 'The requested resource was not found',
      });
    });

    it('should return 400 if mapId is missing', async () => {
      (mockRequest as any).params = {} as MapParams;
      (mockRequest as any).cookies = { access_token: fakeToken };

      await deleteMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('deleteMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting map',
        details: 'MapId is required',
      });
      expect(updateMapService).not.toHaveBeenCalled();
    });

    it('should return 500 for unexpected errors', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(deleteMapService).mockRejectedValue(
        new Error('Database error')
      );

      await deleteMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('deleteMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(deleteMapService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        '123e4567-e89b-12d3-a456-426614175000',
        expect.any(Object)
      );
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting map',
      });
    });

    it('should return 400 for "not found" error from service', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(deleteMapService).mockRejectedValue(new Error('Map not found'));

      await deleteMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('deleteMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(deleteMapService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        '123e4567-e89b-12d3-a456-426614175000',
        expect.any(Object)
      );
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting map',
        details: 'The requested resource was not found',
      });
    });
  });

  describe('getMapByName', () => {
    it('should get a map by name and return 200 with an array', async () => {
      const mockResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestMap',
        owner: '123e4567-e89b-12d3-a456-426614175000',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        map_image: 'http://example.com/image.png',
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            name: 'layer1',
            configuration: {},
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
      (mockRequest as any).params = { name: 'TestMap' };

      vi.mocked(getMapByNameService).mockResolvedValue(mockResponse);

      await getMapByName(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getMapByName');
      expect(getMapByNameService).toHaveBeenCalledWith('TestMap');
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith([
        { id: mockResponse.id, name: mockResponse.name },
      ]);
    });

    it('should return 200 with an empty array if map is not found', async () => {
      (mockRequest as any).params = { name: 'TestMap' };

      vi.mocked(getMapByNameService).mockResolvedValue(null);

      await getMapByName(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getMapByName');
      expect(getMapByNameService).toHaveBeenCalledWith('TestMap');
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith([]);
    });

    it('should return 400 if name is missing or empty', async () => {
      (mockRequest as any).params = { name: '' };

      vi.mocked(getMapByNameService).mockRejectedValue(
        new Error('Name is required')
      );

      await getMapByName(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getMapByName');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map',
        details: 'Name is required',
      });
    });

    it('should return 500 for database errors', async () => {
      (mockRequest as any).params = { name: 'TestMap' };

      vi.mocked(getMapByNameService).mockRejectedValue(
        new Error('Database error')
      );

      await getMapByName(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getMapByName');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(getMapByNameService).toHaveBeenCalledWith('TestMap');
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error retrieving map by name',
      });
    });
  });

  describe('updateMap', () => {
    it('should update a map and return 200', async () => {
      const mockBody: MapBody = {
        name: 'UpdateMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            configuration: { key: 'key1' },
          },
        ],
        plots: [
          {
            id: 'plot1',
            configuration: { key: 'key2' },
          },
        ],
        municipalities: [],
      };
      const mockResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'UpdateMap',
        owner: '123e4567-e89b-12d3-a456-426614175000',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        map_image: VALID_MAP_IMAGE_BASE64,
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            name: 'layer1',
            configuration: { key: 'key1' },
          },
        ],
        plots: [
          {
            id: 'plot1',
            name: 'plot',
            configuration: { key: 'key2' },
          },
        ],
        municipalities: [],
      };
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).cookies = { access_token: fakeToken };
      vi.mocked(updateMapService).mockResolvedValue(mockResponse);
      await updateMap(mockRequest as any, mockReply);
      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('updateMap');
      expect(updateMapService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockBody,
        '123e4567-e89b-12d3-a456-426614175000',
        mockTransaction
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 403 if user is not the owner of a private map', async () => {
      const mockBody: MapBody = {
        name: 'UpdateMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            configuration: { key: 'key1' },
          },
        ],
        plots: [
          {
            id: 'plot1',
            configuration: { key: 'key2' },
          },
        ],
        municipalities: [],
      };
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).cookies = { access_token: fakeToken };
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'not-the-owner-id' },
      });
      vi.mocked(updateMapService).mockRejectedValue(
        new Error('Forbidden access to private map')
      );
      await updateMap(mockRequest as any, mockReply);
      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('updateMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(403);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating map',
        details: 'You do not have permission to access this map',
      });
    });

    it('should return 400 if mapId is missing', async () => {
      const mockBody: MapBody = {
        name: 'UpdateMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            configuration: { key: 'key1' },
          },
        ],
        plots: [
          {
            id: 'plot1',
            configuration: { key: 'key2' },
          },
        ],
        municipalities: [],
      };
      (mockRequest as any).params = {} as MapParams;
      (mockRequest as any).body = mockBody;
      await updateMap(mockRequest as any, mockReply);
      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('updateMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating map',
        details: 'MapId and request body are required',
      });
      expect(updateMapService).not.toHaveBeenCalled();
    });

    it('should return 400 if mapId is empty', async () => {
      const mockBody: MapBody = {
        name: 'UpdateMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            configuration: { key: 'key1' },
          },
        ],
        plots: [
          {
            id: 'plot1',
            configuration: { key: 'key2' },
          },
        ],
        municipalities: [],
      };
      (mockRequest as any).params = { mapId: '' };
      (mockRequest as any).body = mockBody;
      await updateMap(mockRequest as any, mockReply);
      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('updateMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating map',
        details: 'MapId and request body are required',
      });
      expect(updateMapService).not.toHaveBeenCalled();
    });

    it('should return 400 if body is empty', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).body = undefined as unknown as MapBody;
      await updateMap(mockRequest as any, mockReply);
      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('updateMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating map',
        details: 'MapId and request body are required',
      });
      expect(updateMapService).not.toHaveBeenCalled();
    });

    it('should return 400 if map is not found', async () => {
      const mockBody: MapBody = {
        name: 'UpdateMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            configuration: { key: 'key1' },
          },
        ],
        plots: [
          {
            id: 'plot1',
            configuration: { key: 'key2' },
          },
        ],
        municipalities: [],
      };
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).cookies = { access_token: fakeToken };
      vi.mocked(updateMapService).mockResolvedValue(null);
      await updateMap(mockRequest as any, mockReply);
      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('updateMap');
      expect(updateMapService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockBody,
        '123e4567-e89b-12d3-a456-426614175000',
        mockTransaction
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(null);
    });

    it('should return 500 for unexpected errors', async () => {
      const mockBody: MapBody = {
        name: 'UpdateMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            configuration: { key: 'key1' },
          },
        ],
        plots: [
          {
            id: 'plot1',
            configuration: { key: 'key2' },
          },
        ],
        municipalities: [],
      };
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).cookies = { access_token: fakeToken };
      vi.mocked(updateMapService).mockRejectedValue(
        new Error('Database error')
      );
      await updateMap(mockRequest as any, mockReply);
      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('updateMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(updateMapService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockBody,
        '123e4567-e89b-12d3-a456-426614175000',
        mockTransaction
      );
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating map',
      });
    });

    it('should return 400 for "not found" error from service and rollback transaction', async () => {
      const mockBodyNotFound: MapBody = {
        name: 'UpdateMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [],
        plots: [],
        municipalities: [],
      };
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).body = mockBodyNotFound;
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(updateMapService).mockRejectedValue(
        new Error('Layers not found')
      );

      await updateMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('updateMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating map',
        details: 'The requested resource was not found',
      });
    });

    it('should return 400 for unknown errors and rollback transaction', async () => {
      const mockBodyUnknown: MapBody = {
        name: 'UpdateMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [],
        plots: [],
        municipalities: [],
      };
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).body = mockBodyUnknown;
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(updateMapService).mockRejectedValue('Something unexpected');

      await updateMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('updateMap');
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating map',
      });
    });

    it('should return 409 for "already exists" error from service', async () => {
      const mockBody: MapBody = {
        name: 'UpdateMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [],
        plots: [],
        municipalities: [],
      };
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(updateMapService).mockRejectedValue(
        new Error('Map already exists with this name')
      );

      await updateMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('updateMap');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(409);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating map',
        details: 'A map with this name already exists',
      });
    });
  });

  describe('exportMapImage', () => {
    const mapId = 'map-123';
    const cookieHeader = 'access_token=some-token;';
    const mockImageBuffer = Buffer.from('fake-image-data');

    const mockExportData: ExportParams = {
      format: 'png',
      width: 1024,
      height: 768,
      legend: true,
      layers: [],
    };

    it('should return 403 if user is not the owner of a private map', async () => {
      const mockMapData: MapResponse = {
        id: mapId,
        scope: MapScope.PRIVATE,
        owner: 'another-user-id',
        layers: [],
        name: 'Test',
        description: 'Test description',
        style_url: 'http://example.com/style.json',
        map_image: '',
        municipalities: [],
        plots: [],
      };
      (mockRequest as any).params = { mapId };
      (mockRequest as any).query = {
        exportData: JSON.stringify(mockExportData),
      };
      (mockRequest as any).cookies = { access_token: fakeToken };
      (mockRequest as any).headers = { cookie: cookieHeader };

      vi.mocked(getMapByIdService).mockResolvedValue(mockMapData);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'not-the-owner-id' },
      });

      await exportMapImage(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('exportMapImage');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(403);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map',
        details: 'You do not have permission to access this map',
      });
      expect(exportMapAsImage).not.toHaveBeenCalled();
    });

    it('should call exportMapAsImage service and return an image buffer with correct headers', async () => {
      const mockMapData: MapResponse = {
        id: mapId,
        scope: MapScope.PRIVATE,
        owner: '123e4567-e89b-12d3-a456-426614175000',
        layers: [],
        name: 'Test',
        description: 'Test description',
        style_url: 'http://example.com/style.json',
        map_image: '',
        municipalities: [],
        plots: [],
      };
      (mockRequest as any).params = { mapId };
      (mockRequest as any).query = {
        exportData: JSON.stringify(mockExportData),
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(getMapByIdService).mockResolvedValue(mockMapData);
      vi.mocked(exportMapAsImage).mockResolvedValue(mockImageBuffer);

      await exportMapImage(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('exportMapImage');
      expect(exportMapAsImage).toHaveBeenCalledWith(
        mockMapData,
        mockExportData
      );
      expect(mockReply.header).toHaveBeenCalledWith(
        'Content-Type',
        'image/png'
      );
      expect(mockReply.header).toHaveBeenCalledWith(
        'Content-Disposition',
        'attachment; filename="map-export.png"'
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockImageBuffer);
    });

    it('should return 400 if mapId is missing', async () => {
      (mockRequest as any).params = {};
      (mockRequest as any).query = {
        exportData: JSON.stringify(mockExportData),
      };

      await exportMapImage(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('exportMapImage');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting map',
        details: 'mapId is required',
      });
      expect(exportMapAsImage).not.toHaveBeenCalled();
    });

    it('should return 400 if exportData query parameter is missing', async () => {
      (mockRequest as any).params = { mapId };
      (mockRequest as any).query = {};
      (mockRequest as any).cookies = { access_token: fakeToken };
      (mockRequest as any).headers = { cookie: cookieHeader };

      await exportMapImage(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('exportMapImage');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting maps',
        details: 'Invalid exportData query format',
      });
    });

    it('should return 400 if exportData is not valid JSON', async () => {
      (mockRequest as any).params = { mapId };
      (mockRequest as any).query = { exportData: 'this-is-not-json' };
      (mockRequest as any).cookies = { access_token: fakeToken };
      (mockRequest as any).headers = { cookie: cookieHeader };

      await exportMapImage(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('exportMapImage');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting maps',
        details: 'Invalid exportData query format',
      });
    });

    it('should return 400 if service throws an error containing "not found"', async () => {
      (mockRequest as any).params = { mapId };
      (mockRequest as any).query = {
        exportData: JSON.stringify(mockExportData),
      };
      (mockRequest as any).cookies = { access_token: fakeToken };
      (mockRequest as any).headers = { cookie: cookieHeader };
      const errorMessage = 'map not found';
      vi.mocked(exportMapAsImage).mockRejectedValue(new Error(errorMessage));

      await exportMapImage(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('exportMapImage');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting map',
        details: 'The requested resource was not found',
      });
    });

    it('should return 500 for any other unexpected error from the service', async () => {
      (mockRequest as any).params = { mapId };
      (mockRequest as any).query = {
        exportData: JSON.stringify(mockExportData),
      };
      (mockRequest as any).cookies = { access_token: fakeToken };
      (mockRequest as any).headers = { cookie: cookieHeader };
      vi.mocked(exportMapAsImage).mockRejectedValue(
        new Error('Some other error')
      );

      await exportMapImage(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('exportMapImage');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting map',
      });
    });
  });

  describe('exportMapData', () => {
    const mapId = 'map-123';
    const mockGeoJson: GeoJSONFeatureCollection = {
      type: 'FeatureCollection',
      features: [],
    };

    it('should call exportMapAsData service and return a GeoJSON object with correct headers', async () => {
      (mockRequest as any).params = { mapId };
      (mockRequest as any).cookies = { access_token: fakeToken };
      (mockRequest as any).query = {};

      vi.mocked(exportMapAsData).mockResolvedValue(mockGeoJson);

      await exportMapData(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('exportMapData');
      expect(exportMapAsData).toHaveBeenCalledWith(expect.anything(), []);
      expect(mockReply.header).toHaveBeenCalledWith(
        'Content-Type',
        'application/json'
      );
      expect(mockReply.header).toHaveBeenCalledWith(
        'Content-Disposition',
        'attachment; filename="data.json"'
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(JSON.stringify(mockGeoJson));
    });

    it('should return 400 if mapId is missing', async () => {
      (mockRequest as any).params = {};

      await exportMapData(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('exportMapData');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting map',
        details: 'mapId is required',
      });
      expect(exportMapAsData).not.toHaveBeenCalled();
    });

    it('should return 400 if service throws an error containing "not found"', async () => {
      (mockRequest as any).params = { mapId };
      (mockRequest as any).cookies = { access_token: fakeToken };
      (mockRequest as any).query = {};
      const errorMessage = 'map not found for data export';
      vi.mocked(exportMapAsData).mockRejectedValue(new Error(errorMessage));

      await exportMapData(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('exportMapData');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting map',
        details: 'The requested resource was not found',
      });
    });

    it('should return 500 for any other unexpected error from the service', async () => {
      (mockRequest as any).params = { mapId };
      (mockRequest as any).cookies = { access_token: fakeToken };
      vi.mocked(exportMapAsData).mockRejectedValue(
        new Error('Unexpected database error')
      );

      await exportMapData(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('exportMapData');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting map',
      });
    });

    it('should return 403 if user attempts to export a private map they do not own', async () => {
      (mockRequest as any).params = { mapId };
      (mockRequest as any).cookies = { access_token: fakeToken };
      (mockRequest as any).query = {};

      const privateMap: MapResponse = {
        id: mapId,
        name: 'Private Map',
        description: 'Test private map',
        style_url: 'http://example.com/style.json',
        map_image: VALID_MAP_IMAGE_BASE64,
        scope: MapScope.PRIVATE,
        owner: 'different-user-id',
        layers: [],
        plots: [],
        municipalities: [],
      };

      vi.mocked(getMapByIdService).mockResolvedValue(privateMap);

      await exportMapData(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('exportMapData');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(403);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map',
        details: 'You do not have permission to access this map',
      });
      expect(exportMapAsData).not.toHaveBeenCalled();
    });

    it('should return 400 if layers query parameter is invalid JSON', async () => {
      (mockRequest as any).params = { mapId };
      (mockRequest as any).cookies = { access_token: fakeToken };
      (mockRequest as any).query = { layers: 'invalid-json{' };

      const publicMap: MapResponse = {
        id: mapId,
        name: 'Public Map',
        description: 'Test public map',
        style_url: 'http://example.com/style.json',
        map_image: VALID_MAP_IMAGE_BASE64,
        scope: MapScope.PUBLIC,
        owner: '123e4567-e89b-12d3-a456-426614175000',
        layers: [],
        plots: [],
        municipalities: [],
      };

      vi.mocked(getMapByIdService).mockResolvedValue(publicMap);

      await exportMapData(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('exportMapData');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting map',
        details: 'Invalid layers format',
      });
      expect(exportMapAsData).not.toHaveBeenCalled();
    });
  });

  describe('getInstanceFile', () => {
    const mapId = 'map-123';
    const reportId = 'report-456';
    const instanceId = 'instance-789';
    const instanceErrorMessage = 'Error fetching report instance file';

    it('should return instance file with correct headers when all validations pass', async () => {
      (mockRequest as any).params = { mapId, reportId, instanceId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      const mockInstance = {
        id: instanceId,
        report_id: reportId,
        report: {
          id: reportId,
          map_id: mapId,
        },
        document: {
          content: Buffer.from('PDF content'),
        },
      };

      vi.mocked(getInstanceByIdService).mockResolvedValue(mockInstance as any);

      await getInstanceFile(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getInstanceFile');
      expect(getInstanceByIdService).toHaveBeenCalledWith(
        instanceId,
        '123e4567-e89b-12d3-a456-426614175000'
      );
      expect(mockReply.header).toHaveBeenCalledWith(
        'Content-Disposition',
        `attachment; filename="report-${instanceId}.pdf"`
      );
      expect(mockReply.header).toHaveBeenCalledWith(
        'Content-Type',
        'application/octet-stream'
      );
      expect(mockReply.send).toHaveBeenCalledWith(
        mockInstance.document.content
      );
    });

    it('should return 400 when instance is not found', async () => {
      (mockRequest as any).params = { mapId, reportId, instanceId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(getInstanceByIdService).mockResolvedValue(null);

      await getInstanceFile(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getInstanceFile');
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: instanceErrorMessage,
        details: 'Instance not found',
      });
    });

    it('should return 400 when instance has no report', async () => {
      (mockRequest as any).params = { mapId, reportId, instanceId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      const mockInstance = {
        id: instanceId,
        report_id: reportId,
        report: null,
        document: {
          content: Buffer.from('PDF content'),
        },
      };

      vi.mocked(getInstanceByIdService).mockResolvedValue(mockInstance as any);

      await getInstanceFile(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getInstanceFile');
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: instanceErrorMessage,
        details: 'Instance not found',
      });
    });

    it('should return 400 when instance has no document', async () => {
      (mockRequest as any).params = { mapId, reportId, instanceId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      const mockInstance = {
        id: instanceId,
        report_id: reportId,
        report: {
          id: reportId,
          map_id: mapId,
        },
        document: null,
      };

      vi.mocked(getInstanceByIdService).mockResolvedValue(mockInstance as any);

      await getInstanceFile(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getInstanceFile');
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: instanceErrorMessage,
        details: 'Instance not found',
      });
    });

    it('should return 400 when mapId does not match', async () => {
      (mockRequest as any).params = {
        mapId: 'wrong-map',
        reportId,
        instanceId,
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      const mockInstance = {
        id: instanceId,
        report_id: reportId,
        report: {
          id: reportId,
          map_id: mapId,
        },
        document: {
          content: Buffer.from('PDF content'),
        },
      };

      vi.mocked(getInstanceByIdService).mockResolvedValue(mockInstance as any);

      await getInstanceFile(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getInstanceFile');
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: instanceErrorMessage,
        details: 'Instance not found',
      });
    });

    it('should return 400 when reportId does not match', async () => {
      (mockRequest as any).params = {
        mapId,
        reportId: 'wrong-report',
        instanceId,
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      const mockInstance = {
        id: instanceId,
        report_id: reportId,
        report: {
          id: reportId,
          map_id: mapId,
        },
        document: {
          content: Buffer.from('PDF content'),
        },
      };

      vi.mocked(getInstanceByIdService).mockResolvedValue(mockInstance as any);

      await getInstanceFile(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getInstanceFile');
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: instanceErrorMessage,
        details: 'Instance not found',
      });
    });

    it('should return 403 when user does not have access', async () => {
      (mockRequest as any).params = { mapId, reportId, instanceId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      const forbiddenError = new Error('Access denied');
      (forbiddenError as any).statusCode = 403;

      vi.mocked(getInstanceByIdService).mockRejectedValue(forbiddenError);

      await getInstanceFile(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getInstanceFile');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(403);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: instanceErrorMessage,
        details: 'You do not have access to this instance',
      });
    });

    it('should return 500 for other errors', async () => {
      (mockRequest as any).params = { mapId, reportId, instanceId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(getInstanceByIdService).mockRejectedValue(
        new Error('Database error')
      );

      await getInstanceFile(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('getInstanceFile');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: instanceErrorMessage,
      });
    });
  });

  describe('checkMapDependencies', () => {
    it('should return 200 with hasDependencies false when map has no dependencies', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      const mockDependencies = {
        Map: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          style_url: 'http://example.com/style.json',
          created_at: new Date('2025-01-20'),
          updated_at: new Date('2025-01-20'),
          Reports: [],
          Plots: [],
          Municipalities: [],
          actions: 'remove',
        },
      };

      vi.mocked(checkMapDependenciesService).mockResolvedValue(
        mockDependencies as any
      );

      await checkMapDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapDependencies');
      expect(checkMapDependenciesService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: false,
        dependencies: null,
      });
    });

    it('should return 200 with hasDependencies true when map has report dependencies', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      const mockDependencies = {
        Map: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          style_url: 'http://example.com/style.json',
          created_at: new Date('2025-01-20'),
          updated_at: new Date('2025-01-20'),
          Reports: [
            {
              id: 'report-1',
              name: 'Report 1',
            },
          ],
          Plots: [],
          Municipalities: [],
          actions: 'disassociate',
        },
      };

      vi.mocked(checkMapDependenciesService).mockResolvedValue(
        mockDependencies as any
      );

      await checkMapDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapDependencies');
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: true,
        dependencies: mockDependencies,
      });
    });

    it('should return 200 with hasDependencies true when map has plot dependencies', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      const mockDependencies = {
        Map: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          style_url: 'http://example.com/style.json',
          created_at: new Date('2025-01-20'),
          updated_at: new Date('2025-01-20'),
          Reports: [],
          Plots: [
            {
              id: 'plot-1',
              name: 'Plot 1',
            },
          ],
          Municipalities: [],
          actions: 'disassociate',
        },
      };

      vi.mocked(checkMapDependenciesService).mockResolvedValue(
        mockDependencies as any
      );

      await checkMapDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapDependencies');
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: true,
        dependencies: mockDependencies,
      });
    });

    it('should return 200 with hasDependencies true when map has municipality dependencies', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      const mockDependencies = {
        Map: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestMap',
          style_url: 'http://example.com/style.json',
          created_at: new Date('2025-01-20'),
          updated_at: new Date('2025-01-20'),
          Reports: [],
          Plots: [],
          Municipalities: [
            {
              id: 'municipality-1',
              name: 'Municipality 1',
            },
          ],
          actions: 'disassociate',
        },
      };

      vi.mocked(checkMapDependenciesService).mockResolvedValue(
        mockDependencies as any
      );

      await checkMapDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapDependencies');
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: true,
        dependencies: mockDependencies,
      });
    });

    it('should return 400 if mapId is missing', async () => {
      (mockRequest as any).params = {} as MapParams;
      (mockRequest as any).cookies = { access_token: fakeToken };

      await checkMapDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapDependencies');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'mapId is required',
      });
      expect(checkMapDependenciesService).not.toHaveBeenCalled();
    });

    it('should return 400 if map is not found', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(checkMapDependenciesService).mockRejectedValue(
        new Error('Map not found')
      );

      await checkMapDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapDependencies');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error checking map dependencies',
        details: 'The requested resource was not found',
      });
    });

    it('should return 500 if mapId validation fails', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(checkMapDependenciesService).mockRejectedValue(
        new Error('mapId is required')
      );

      await checkMapDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapDependencies');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error checking map dependencies',
        details: 'A required field is missing',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      (mockRequest as any).params = {
        mapId: '123e4567-e89b-12d3-a456-426614174000',
      };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(checkMapDependenciesService).mockRejectedValue(
        new Error('Database error')
      );

      await checkMapDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapDependencies');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error checking map dependencies',
      });
    });
  });

  describe('checkMapLayerDependencies', () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const layerId = '223e4567-e89b-12d3-a456-426614174001';

    it('should return layer dependencies with hasDependencies true', async () => {
      (mockRequest as any).params = { mapId, layerId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      const mockDependencies = {
        Layer: {
          key: layerId,
          datalayer_id: 'datalayer-123',
          configuration: { name: 'Test Layer' },
          actions: 'remove',
          Map: {
            id: mapId,
            name: 'Mock Map',
            created_at: '2026-01-19T16:12:11.295Z',
            updated_at: '2026-01-19T16:12:11.295Z',
            actions: 'remove',
            Reports: [
              {
                id: 'report-1',
                name: 'Report 1',
                layers: [layerId],
                created_at: '2026-01-22T15:23:24.941Z',
                updated_at: '2026-01-22T15:26:16.136Z',
                actions: 'remove',
              },
            ],
          },
        },
      };

      vi.mocked(checkMapLayerDependenciesService).mockResolvedValue(
        mockDependencies as any
      );

      await checkMapLayerDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe(
        'checkMapLayerDependencies'
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: true,
        dependencies: mockDependencies,
      });
      expect(checkMapLayerDependenciesService).toHaveBeenCalledWith(
        mapId,
        layerId
      );
    });

    it('should return hasDependencies false when no dependencies found', async () => {
      (mockRequest as any).params = { mapId, layerId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(checkMapLayerDependenciesService).mockResolvedValue(null);

      await checkMapLayerDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe(
        'checkMapLayerDependencies'
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: false,
        dependencies: null,
      });
    });

    it('should return 400 when mapId is missing', async () => {
      (mockRequest as any).params = { layerId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      await checkMapLayerDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe(
        'checkMapLayerDependencies'
      );
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'mapId and layerId are required',
      });
    });

    it('should return 400 when layerKey is missing', async () => {
      (mockRequest as any).params = { mapId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      await checkMapLayerDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe(
        'checkMapLayerDependencies'
      );
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'mapId and layerId are required',
      });
    });

    it('should return 400 when map is not found', async () => {
      (mockRequest as any).params = { mapId, layerId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(checkMapLayerDependenciesService).mockRejectedValue(
        new Error('Map not found')
      );

      await checkMapLayerDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe(
        'checkMapLayerDependencies'
      );
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error checking map layer dependencies',
        details: 'The requested resource was not found',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      (mockRequest as any).params = { mapId, layerId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(checkMapLayerDependenciesService).mockRejectedValue(
        new Error('Database error')
      );

      await checkMapLayerDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe(
        'checkMapLayerDependencies'
      );
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error checking map layer dependencies',
      });
    });
  });

  describe('checkMapPlotDependencies', () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const plotId = '223e4567-e89b-12d3-a456-426614174001';

    it('should return plot dependencies with hasDependencies true', async () => {
      (mockRequest as any).params = { mapId, plotId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      const mockDependencies = {
        Plot: {
          id: plotId,
          name: 'Test Plot',
          plot_type: 'chart',
          data_layer_id: 'datalayer-123',
          created_at: '2026-01-19T16:12:11.295Z',
          updated_at: '2026-01-19T16:12:11.295Z',
          actions: 'remove',
          Map: {
            id: mapId,
            name: 'Mock Map',
            style_url: '6bf7b16f-4170-44c5-aa03-b5ce2cef1473',
            created_at: '2026-01-19T16:12:11.295Z',
            updated_at: '2026-01-19T16:12:11.295Z',
            actions: 'disassociate',
            Reports: [
              {
                id: 'report-1',
                name: 'Report 1',
                layers: [],
                plots: [plotId],
                created_at: '2026-01-22T15:23:24.941Z',
                updated_at: '2026-01-22T15:26:16.136Z',
                actions: 'disassociate',
              },
            ],
          },
        },
      };

      vi.mocked(checkMapPlotDependenciesService).mockResolvedValue(
        mockDependencies as any
      );

      await checkMapPlotDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapPlotDependencies');
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: true,
        dependencies: mockDependencies,
      });
      expect(checkMapPlotDependenciesService).toHaveBeenCalledWith(
        mapId,
        plotId
      );
    });

    it('should return hasDependencies false when no dependencies found', async () => {
      (mockRequest as any).params = { mapId, plotId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(checkMapPlotDependenciesService).mockResolvedValue(null);

      await checkMapPlotDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapPlotDependencies');
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: false,
        dependencies: null,
      });
    });

    it('should return 400 when mapId is missing', async () => {
      (mockRequest as any).params = { plotId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      await checkMapPlotDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapPlotDependencies');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'mapId and plotId are required',
      });
    });

    it('should return 400 when plotId is missing', async () => {
      (mockRequest as any).params = { mapId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      await checkMapPlotDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapPlotDependencies');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'mapId and plotId are required',
      });
    });

    it('should return 400 when map is not found', async () => {
      (mockRequest as any).params = { mapId, plotId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(checkMapPlotDependenciesService).mockRejectedValue(
        new Error('Map not found')
      );

      await checkMapPlotDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapPlotDependencies');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error checking map plot dependencies',
        details: 'The requested resource was not found',
      });
    });

    it('should return 400 when plot is not found', async () => {
      (mockRequest as any).params = { mapId, plotId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(checkMapPlotDependenciesService).mockRejectedValue(
        new Error('Plot not found')
      );

      await checkMapPlotDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapPlotDependencies');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error checking map plot dependencies',
        details: 'The requested resource was not found',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      (mockRequest as any).params = { mapId, plotId };
      (mockRequest as any).cookies = { access_token: fakeToken };

      vi.mocked(checkMapPlotDependenciesService).mockRejectedValue(
        new Error('Database error')
      );

      await checkMapPlotDependencies(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.file).toBe('map.controller.ts');
      expect(mockRequest.raw.context.function).toBe('checkMapPlotDependencies');
      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error checking map plot dependencies',
      });
    });
  });
});
