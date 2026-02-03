// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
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
  },
}));

vi.mock('../../../src/providers/provider-resolver', () => ({
  authProvider: {
    getUserInfo: vi.fn(),
  },
}));

describe('map.controller', () => {
  let mockReply: FastifyReply;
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
      const mockRequest: FastifyRequest<{ Body: MapBody }> = {
        body: mockBody,
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(createMapService).mockResolvedValue(mockResponse);

      await createMap(mockRequest, mockReply);

      expect(createMapService).toHaveBeenCalledWith(
        mockBody,
        '123e4567-e89b-12d3-a456-426614175000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(201);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 400 for invalid not body', async () => {
      await createMap({} as any, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating map',
        details: 'Request body is required',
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
      const mockRequest: FastifyRequest<{ Body: MapBody }> = {
        body: mockBody,
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(createMapService).mockRejectedValue(
        new Error('Database error')
      );

      await createMap(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating map',
      });
    });

    it('should return 400 for unexpected errors', async () => {
      const mockBody: MapBody = {
        name: 'TestMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [
          {
            id: 'lay1',
            configuration: {
              key: 'key1',
            },
          },
        ],
        plots: [
          {
            id: 'plot1',
            configuration: {
              key: 'key2',
            },
          },
        ],
        municipalities: [],
      };
      const mockRequest: FastifyRequest<{ Body: MapBody }> = {
        body: mockBody,
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(createMapService).mockRejectedValue(
        new Error('Database error')
      );

      await createMap(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating map',
      });
    });

    it('should return 400 for "Body and UserId are required" error from service', async () => {
      const mockBody: MapBody = {
        name: 'TestMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [],
        plots: [],
        municipalities: [],
      };
      const mockRequest: FastifyRequest<{ Body: MapBody }> = {
        body: mockBody,
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(createMapService).mockRejectedValue(
        new Error('Body and UserId are required')
      );

      await createMap(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating map',
        details: 'Body and UserId are required',
      });
    });

    it('should return 400 for unknown errors', async () => {
      const mockBody: MapBody = {
        name: 'TestMap',
        description: 'Description Test',
        style_url: 'http://example.com/style.json',
        scope: MapScope.PRIVATE,
        layers: [],
        plots: [],
        municipalities: [],
      };
      const mockRequest: FastifyRequest<{ Body: MapBody }> = {
        body: mockBody,
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(createMapService).mockRejectedValue('Something unexpected');

      await createMap(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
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
      const mockRequest: FastifyRequest<{ Body: MapBody }> = {
        body: mockBody,
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(createMapService).mockRejectedValue(
        new Error('Layers not found')
      );

      await createMap(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating map',
        details: 'Layers not found',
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
      const mockRequest = {
        query: {},
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(listMapsService).mockResolvedValue(mockResponse);

      await listMaps(mockRequest, mockReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(listMapsService).toHaveBeenCalledWith(
        [],
        '123e4567-e89b-12d3-a456-426614175000'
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
      const mockFilters = [
        { field: 'name', operator: 'eq', value: 'FilteredMap' },
      ];
      const mockRequest = {
        query: {
          filters: JSON.stringify(mockFilters),
        },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(listMapsService).mockResolvedValue(mockResponse);

      await listMaps(mockRequest, mockReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(listMapsService).toHaveBeenCalledWith(
        mockFilters,
        '123e4567-e89b-12d3-a456-426614175000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 400 if authProvider.getUserInfo throws an error', async () => {
      const mockRequest = {
        query: {},
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(authProvider.getUserInfo).mockRejectedValue(
        new Error('Auth error')
      );

      await listMaps(mockRequest, mockReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(listMapsService).not.toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching maps',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      const mockRequest = {
        query: {},
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(listMapsService).mockRejectedValue(new Error('Database error'));

      await listMaps(mockRequest, mockReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(listMapsService).toHaveBeenCalledWith(
        [],
        '123e4567-e89b-12d3-a456-426614175000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching maps',
      });
    });

    it('should return 400 if filters query is not valid JSON', async () => {
      const mockRequest = {
        query: {
          filters: 'not-a-valid-json',
        },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      await listMaps(mockRequest, mockReply);

      expect(authProvider.getUserInfo).not.toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching maps',
        details: 'Invalid filters format',
      });
    });

    it('should return 400 if userId is missing from authProvider', async () => {
      const mockRequest = {
        query: {},
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: undefined },
      });

      await listMaps(mockRequest, mockReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(listMapsService).not.toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching maps',
        details: 'UserId is required',
      });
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
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(getMapByIdService).mockResolvedValue(mockResponse);

      await getMapById(mockRequest, mockReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(getMapByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 400 if mapId is missing', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: {} as MapParams,
      } as FastifyRequest<{ Params: MapParams }>;

      await getMapById(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map by Id',
        details: 'MapId is required',
      });
      expect(getMapByIdService).not.toHaveBeenCalled();
    });

    it('should return 400 if mapId is empty', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '' },
      } as FastifyRequest<{ Params: MapParams }>;

      await getMapById(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map by Id',
        details: 'MapId is required',
      });
      expect(getMapByIdService).not.toHaveBeenCalled();
    });

    it('should return 400 if map is not found', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(getMapByIdService).mockResolvedValue(null);

      await getMapById(mockRequest, mockReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(getMapByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(404);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map by Id',
        details: 'Map not found',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(getMapByIdService).mockRejectedValue(
        new Error('Database error')
      );

      await getMapById(mockRequest, mockReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(getMapByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map',
      });
    });

    it('should return 400 for "MapId is required" error from service', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: 'some-id' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(getMapByIdService).mockRejectedValue(
        new Error('MapId is required')
      );

      await getMapById(mockRequest, mockReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map by Id',
        details: 'MapId is required',
      });
    });

    it('should return 400 for unknown errors', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: 'some-id' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(getMapByIdService).mockRejectedValue('Something unexpected');

      await getMapById(mockRequest, mockReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map',
      });
    });

    it('should return 403 if map is private and user is not the owner', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(getMapByIdService).mockRejectedValue(
        new Error('Forbidden access to private map')
      );

      await getMapById(mockRequest, mockReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
      expect(getMapByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(403);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map by Id',
        details: 'Forbidden access to private map',
      });
    });
  });

  describe('deleteMap', () => {
    it('should delete a map and return 204', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(deleteMapService).mockResolvedValue(true);

      await deleteMap(mockRequest, mockReply);

      expect(deleteMapService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        '123e4567-e89b-12d3-a456-426614175000',
        expect.any(Object)
      );
      expect(mockReply.status).toHaveBeenCalledWith(204);
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return 403 if user is not the owner of a private map', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'not-the-owner-id' },
      });
      vi.mocked(deleteMapService).mockRejectedValue(
        new Error('Forbidden access to private map')
      );

      await deleteMap(mockRequest, mockReply);

      expect(deleteMapService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        'not-the-owner-id',
        expect.any(Object)
      );
      expect(mockReply.status).toHaveBeenCalledWith(403);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting map',
        details: 'Forbidden access to private map',
      });
    });

    it('should return 400 if map is not found', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(deleteMapService).mockResolvedValue(false);

      await deleteMap(mockRequest, mockReply);

      expect(deleteMapService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        '123e4567-e89b-12d3-a456-426614175000',
        expect.any(Object)
      );
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting map',
        details: 'Map not found',
      });
    });

    it('should return 400 if mapId is missing', async () => {
      const mockRequest: FastifyRequest<{
        Params: MapParams;
      }> = {
        params: {} as MapParams,
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      await deleteMap(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting map',
        details: 'mapId is required',
      });
      expect(updateMapService).not.toHaveBeenCalled();
    });

    it('should return 500 for unexpected errors', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(deleteMapService).mockRejectedValue(
        new Error('Database error')
      );

      await deleteMap(mockRequest, mockReply);

      expect(deleteMapService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        '123e4567-e89b-12d3-a456-426614175000',
        expect.any(Object)
      );
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting map',
      });
    });

    it('should return 400 for "not found" error from service', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(deleteMapService).mockRejectedValue(new Error('Map not found'));

      await deleteMap(mockRequest, mockReply);

      expect(deleteMapService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        '123e4567-e89b-12d3-a456-426614175000',
        expect.any(Object)
      );
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting map',
        details: 'Map not found',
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
      const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
        params: { name: 'TestMap' },
      } as FastifyRequest<{ Params: { name: string } }>;

      vi.mocked(getMapByNameService).mockResolvedValue(mockResponse);

      await getMapByName(mockRequest, mockReply);

      expect(getMapByNameService).toHaveBeenCalledWith('TestMap');
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith([mockResponse]);
    });

    it('should return 200 with an empty array if map is not found', async () => {
      const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
        params: { name: 'TestMap' },
      } as FastifyRequest<{ Params: { name: string } }>;

      vi.mocked(getMapByNameService).mockResolvedValue(null);

      await getMapByName(mockRequest, mockReply);

      expect(getMapByNameService).toHaveBeenCalledWith('TestMap');
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith([]);
    });

    it('should return 400 if name is missing or empty', async () => {
      const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
        params: { name: '' },
      } as FastifyRequest<{ Params: { name: string } }>;

      vi.mocked(getMapByNameService).mockRejectedValue(
        new Error('Name is required')
      );

      await getMapByName(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map',
        details: 'Name is required',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
        params: { name: 'TestMap' },
      } as FastifyRequest<{ Params: { name: string } }>;

      vi.mocked(getMapByNameService).mockRejectedValue(
        new Error('Database error')
      );

      await getMapByName(mockRequest, mockReply);

      expect(getMapByNameService).toHaveBeenCalledWith('TestMap');
      expect(mockReply.status).toHaveBeenCalledWith(400);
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
      const mockRequest: FastifyRequest<{
        Params: MapParams;
        Body: MapBody;
      }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        body: mockBody,
        cookies: {
          access_token: fakeToken,
        },
      } as any;
      vi.mocked(updateMapService).mockResolvedValue(mockResponse);
      await updateMap(mockRequest, mockReply);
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
      const mockRequest: FastifyRequest<{
        Params: MapParams;
        Body: MapBody;
      }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        body: mockBody,
        cookies: {
          access_token: fakeToken,
        },
      } as any;
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'not-the-owner-id' },
      });
      vi.mocked(updateMapService).mockRejectedValue(
        new Error('Forbidden access to private map')
      );
      await updateMap(mockRequest, mockReply);
      expect(mockReply.status).toHaveBeenCalledWith(403);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating map',
        details: 'Forbidden access to private map',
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
      const mockRequest: FastifyRequest<{
        Params: MapParams;
        Body: MapBody;
      }> = {
        params: {} as MapParams,
        body: mockBody,
      } as FastifyRequest<{ Params: MapParams; Body: MapBody }>;
      await updateMap(mockRequest, mockReply);
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating map',
        details: 'mapId is required',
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
      const mockRequest: FastifyRequest<{
        Params: MapParams;
        Body: MapBody;
      }> = {
        params: { mapId: '' },
        body: mockBody,
      } as FastifyRequest<{ Params: MapParams; Body: MapBody }>;
      await updateMap(mockRequest, mockReply);
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating map',
        details: 'mapId is required',
      });
      expect(updateMapService).not.toHaveBeenCalled();
    });

    it('should return 400 if body is empty', async () => {
      const mockRequest: FastifyRequest<{
        Params: MapParams;
        Body: MapBody;
      }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        body: undefined as unknown as MapBody,
      } as FastifyRequest<{ Params: MapParams; Body: MapBody }>;
      await updateMap(mockRequest, mockReply);
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating map',
        details: 'Request body is required',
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
      const mockRequest: FastifyRequest<{
        Params: MapParams;
        Body: MapBody;
      }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        body: mockBody,
        cookies: {
          access_token: fakeToken,
        },
      } as any;
      vi.mocked(updateMapService).mockResolvedValue(null);
      await updateMap(mockRequest, mockReply);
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
      const mockRequest: FastifyRequest<{
        Params: MapParams;
        Body: MapBody;
      }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        body: mockBody,
        cookies: {
          access_token: fakeToken,
        },
      } as any;
      vi.mocked(updateMapService).mockRejectedValue(
        new Error('Database error')
      );
      await updateMap(mockRequest, mockReply);
      expect(updateMapService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockBody,
        '123e4567-e89b-12d3-a456-426614175000',
        mockTransaction
      );
      expect(mockReply.status).toHaveBeenCalledWith(400);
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
      const mockRequestNotFound: FastifyRequest<{
        Params: MapParams;
        Body: MapBody;
      }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        body: mockBodyNotFound,
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(updateMapService).mockRejectedValue(
        new Error('Layers not found')
      );

      await updateMap(mockRequestNotFound, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating map',
        details: 'Layers not found',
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
      const mockRequestUnknown: FastifyRequest<{
        Params: MapParams;
        Body: MapBody;
      }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        body: mockBodyUnknown,
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(updateMapService).mockRejectedValue('Something unexpected');

      await updateMap(mockRequestUnknown, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating map',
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
      const mockRequest = {
        params: { mapId },
        query: { exportData: JSON.stringify(mockExportData) },
        cookies: { access_token: fakeToken },
        headers: { cookie: cookieHeader },
      } as any;

      vi.mocked(getMapByIdService).mockResolvedValue(mockMapData);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'not-the-owner-id' },
      });

      await exportMapImage(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(403);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map',
        details: 'Forbidden access to private map',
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
      const mockRequest = {
        params: { mapId },
        query: { exportData: JSON.stringify(mockExportData) },
        cookies: { access_token: fakeToken },
      } as any;

      vi.mocked(getMapByIdService).mockResolvedValue(mockMapData);
      vi.mocked(exportMapAsImage).mockResolvedValue(mockImageBuffer);

      await exportMapImage(mockRequest, mockReply);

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
      const mockRequest = {
        params: {},
        query: { exportData: JSON.stringify(mockExportData) },
      } as any;

      await exportMapImage(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting map',
        details: 'mapId is required',
      });
      expect(exportMapAsImage).not.toHaveBeenCalled();
    });

    it('should return 400 if exportData query parameter is missing', async () => {
      const mockRequest = {
        params: { mapId },
        query: {},
        cookies: { access_token: fakeToken },
        headers: { cookie: cookieHeader },
      } as any;

      await exportMapImage(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Missing export data',
        details: 'exportData query parameter is required.',
      });
    });

    it('should return 400 if exportData is not valid JSON', async () => {
      const mockRequest = {
        params: { mapId },
        query: { exportData: 'this-is-not-json' },
        cookies: { access_token: fakeToken },
        headers: { cookie: cookieHeader },
      } as any;

      await exportMapImage(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting maps',
        details: 'Invalid exportData query format',
      });
    });

    it('should return 400 if service throws an error containing "not found"', async () => {
      const mockRequest = {
        params: { mapId },
        query: { exportData: JSON.stringify(mockExportData) },
        cookies: { access_token: fakeToken },
        headers: { cookie: cookieHeader },
      } as any;
      const errorMessage = 'map not found';
      vi.mocked(exportMapAsImage).mockRejectedValue(new Error(errorMessage));

      await exportMapImage(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting map',
        details: errorMessage,
      });
    });

    it('should return 400 for any other unexpected error from the service', async () => {
      const mockRequest = {
        params: { mapId },
        query: { exportData: JSON.stringify(mockExportData) },
        cookies: { access_token: fakeToken },
        headers: { cookie: cookieHeader },
      } as any;
      vi.mocked(exportMapAsImage).mockRejectedValue(
        new Error('Some other error')
      );

      await exportMapImage(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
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
      const mockRequest = {
        params: { mapId },
        cookies: { access_token: fakeToken },
        query: {},
      } as any;

      vi.mocked(exportMapAsData).mockResolvedValue(mockGeoJson);

      await exportMapData(mockRequest, mockReply);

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
      expect(mockReply.send).toHaveBeenCalledWith(mockGeoJson);
    });

    it('should return 400 if mapId is missing', async () => {
      const mockRequest = {
        params: {},
      } as any;

      await exportMapData(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting map',
        details: 'mapId is required',
      });
      expect(exportMapAsData).not.toHaveBeenCalled();
    });

    it('should return 400 if service throws an error containing "not found"', async () => {
      const mockRequest = {
        params: { mapId },
        cookies: { access_token: fakeToken },
        query: {},
      } as any;
      const errorMessage = 'map not found for data export';
      vi.mocked(exportMapAsData).mockRejectedValue(new Error(errorMessage));

      await exportMapData(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting map',
        details: errorMessage,
      });
    });

    it('should return 400 for any other unexpected error from the service', async () => {
      const mockRequest = {
        params: { mapId },
        cookies: { access_token: fakeToken },
      } as any;
      vi.mocked(exportMapAsData).mockRejectedValue(
        new Error('Unexpected database error')
      );

      await exportMapData(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error exporting map',
      });
    });
  });

  describe('getInstanceFile', () => {
    const mapId = 'map-123';
    const reportId = 'report-456';
    const instanceId = 'instance-789';
    const instanceErrorMessage = 'Error fetching report instance file';

    it('should return instance file with correct headers when all validations pass', async () => {
      const mockRequest = {
        params: { mapId, reportId, instanceId },
        cookies: { access_token: fakeToken },
      } as any;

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

      await getInstanceFile(mockRequest, mockReply);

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
      const mockRequest = {
        params: { mapId, reportId, instanceId },
        cookies: { access_token: fakeToken },
      } as any;

      vi.mocked(getInstanceByIdService).mockResolvedValue(null);

      await getInstanceFile(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: instanceErrorMessage,
        details: 'Instance not found',
      });
    });

    it('should return 400 when instance has no report', async () => {
      const mockRequest = {
        params: { mapId, reportId, instanceId },
        cookies: { access_token: fakeToken },
      } as any;

      const mockInstance = {
        id: instanceId,
        report_id: reportId,
        report: null,
        document: {
          content: Buffer.from('PDF content'),
        },
      };

      vi.mocked(getInstanceByIdService).mockResolvedValue(mockInstance as any);

      await getInstanceFile(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: instanceErrorMessage,
        details: 'Instance not found',
      });
    });

    it('should return 400 when instance has no document', async () => {
      const mockRequest = {
        params: { mapId, reportId, instanceId },
        cookies: { access_token: fakeToken },
      } as any;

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

      await getInstanceFile(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: instanceErrorMessage,
        details: 'Instance not found',
      });
    });

    it('should return 400 when mapId does not match', async () => {
      const mockRequest = {
        params: { mapId: 'wrong-map', reportId, instanceId },
        cookies: { access_token: fakeToken },
      } as any;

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

      await getInstanceFile(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: instanceErrorMessage,
        details: 'Instance not found',
      });
    });

    it('should return 400 when reportId does not match', async () => {
      const mockRequest = {
        params: { mapId, reportId: 'wrong-report', instanceId },
        cookies: { access_token: fakeToken },
      } as any;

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

      await getInstanceFile(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: instanceErrorMessage,
        details: 'Instance not found',
      });
    });

    it('should return 403 when user does not have access', async () => {
      const mockRequest = {
        params: { mapId, reportId, instanceId },
        cookies: { access_token: fakeToken },
      } as any;

      const forbiddenError = new Error('Access denied');
      (forbiddenError as any).statusCode = 403;

      vi.mocked(getInstanceByIdService).mockRejectedValue(forbiddenError);

      await getInstanceFile(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(403);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: instanceErrorMessage,
        details: 'Forbidden: You do not have access to this instance',
      });
    });

    it('should return 500 for other errors', async () => {
      const mockRequest = {
        params: { mapId, reportId, instanceId },
        cookies: { access_token: fakeToken },
      } as any;

      vi.mocked(getInstanceByIdService).mockRejectedValue(
        new Error('Database error')
      );

      await getInstanceFile(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: instanceErrorMessage,
        details:
          'Error processing the request on the server. Please try again later',
      });
    });
  });

  describe('checkMapDependencies', () => {
    it('should return 200 with hasDependencies false when map has no dependencies', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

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

      await checkMapDependencies(mockRequest, mockReply);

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
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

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

      await checkMapDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: true,
        dependencies: mockDependencies,
      });
    });

    it('should return 200 with hasDependencies true when map has plot dependencies', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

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

      await checkMapDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: true,
        dependencies: mockDependencies,
      });
    });

    it('should return 200 with hasDependencies true when map has municipality dependencies', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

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

      await checkMapDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: true,
        dependencies: mockDependencies,
      });
    });

    it('should return 400 if mapId is missing', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: {} as MapParams,
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      await checkMapDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'mapId is required',
      });
      expect(checkMapDependenciesService).not.toHaveBeenCalled();
    });

    it('should return 404 if map is not found', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(checkMapDependenciesService).mockRejectedValue(
        new Error('Map not found')
      );

      await checkMapDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(404);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Map not found',
      });
    });

    it('should return 400 if mapId validation fails', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(checkMapDependenciesService).mockRejectedValue(
        new Error('mapId is required')
      );

      await checkMapDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'mapId is required',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId: '123e4567-e89b-12d3-a456-426614174000' },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(checkMapDependenciesService).mockRejectedValue(
        new Error('Database error')
      );

      await checkMapDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error checking map dependencies',
      });
    });
  });

  describe('checkMapLayerDependencies', () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const layerKey = 'datalayer-123-circle';

    it('should return layer dependencies with hasDependencies true', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId, layerKey },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      const mockDependencies = {
        Layer: {
          key: layerKey,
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
                layers: [layerKey],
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

      await checkMapLayerDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: true,
        dependencies: mockDependencies,
      });
      expect(checkMapLayerDependenciesService).toHaveBeenCalledWith(
        mapId,
        layerKey
      );
    });

    it('should return hasDependencies false when no dependencies found', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId, layerKey },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(checkMapLayerDependenciesService).mockResolvedValue(null);

      await checkMapLayerDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: false,
        dependencies: null,
      });
    });

    it('should return 400 when mapId is missing', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { layerKey },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      await checkMapLayerDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'mapId is required',
      });
    });

    it('should return 400 when layerKey is missing', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      await checkMapLayerDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'layerKey is required',
      });
    });

    it('should return 404 when map is not found', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId, layerKey },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(checkMapLayerDependenciesService).mockRejectedValue(
        new Error('Map not found')
      );

      await checkMapLayerDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(404);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Map not found',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      const mockRequest: FastifyRequest<{ Params: MapParams }> = {
        params: { mapId, layerKey },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(checkMapLayerDependenciesService).mockRejectedValue(
        new Error('Database error')
      );

      await checkMapLayerDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error checking map dependencies',
      });
    });
  });

  describe('checkMapPlotDependencies', () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const plotId = '223e4567-e89b-12d3-a456-426614174001';

    it('should return plot dependencies with hasDependencies true', async () => {
      const mockRequest: FastifyRequest<{
        Params: { mapId: string; plotId: string };
      }> = {
        params: { mapId, plotId },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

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

      await checkMapPlotDependencies(mockRequest, mockReply);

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
      const mockRequest: FastifyRequest<{
        Params: { mapId: string; plotId: string };
      }> = {
        params: { mapId, plotId },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(checkMapPlotDependenciesService).mockResolvedValue(null);

      await checkMapPlotDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: false,
        dependencies: null,
      });
    });

    it('should return 400 when mapId is missing', async () => {
      const mockRequest: FastifyRequest<{
        Params: { mapId: string; plotId: string };
      }> = {
        params: { plotId },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      await checkMapPlotDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'mapId is required',
      });
    });

    it('should return 400 when plotId is missing', async () => {
      const mockRequest: FastifyRequest<{
        Params: { mapId: string; plotId: string };
      }> = {
        params: { mapId },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      await checkMapPlotDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'plotId is required',
      });
    });

    it('should return 404 when map is not found', async () => {
      const mockRequest: FastifyRequest<{
        Params: { mapId: string; plotId: string };
      }> = {
        params: { mapId, plotId },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(checkMapPlotDependenciesService).mockRejectedValue(
        new Error('Map not found')
      );

      await checkMapPlotDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(404);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Map not found',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      const mockRequest: FastifyRequest<{
        Params: { mapId: string; plotId: string };
      }> = {
        params: { mapId, plotId },
        cookies: {
          access_token: fakeToken,
        },
      } as any;

      vi.mocked(checkMapPlotDependenciesService).mockRejectedValue(
        new Error('Database error')
      );

      await checkMapPlotDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error checking map plot dependencies',
      });
    });
  });
});
