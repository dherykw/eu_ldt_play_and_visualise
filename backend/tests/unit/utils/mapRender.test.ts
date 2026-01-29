// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import https from 'node:https';
import { EventEmitter } from 'node:events';
import {
  getData,
  combineBoundaries,
  calculateZoomFromBounds,
} from '../../../src/utils/mapExport';
import {
  sortLayers,
  mapLayerConfigToLayerProps,
} from '../../../src/utils/mapsLayers';
import { getProcessedMapSource } from '../../../src/utils/getProcessedMapSource';
import { renderMap, customMapRequest } from '../../../src/utils/mapRender';
import { MapResponse } from '../../../src/utils/maps.mapper';
import { DataLayerDataType } from '../../../src/types/dataLayer.types';
import { MapScope } from '../../../src/types/map.types';

let globalMockMapInstance: any;
function MockMap() {
  return globalMockMapInstance;
}
vi.mock('@maplibre/maplibre-gl-native', () => {
  return {
    default: { Map: MockMap },
    Map: MockMap,
  };
});

vi.mock('../../../../src/services/map.service');
vi.mock('node:https');
vi.mock('../../../src/utils/mapExport', () => ({
  getData: vi.fn(),
  combineBoundaries: vi.fn(),
  calculateZoomFromBounds: vi.fn(),
}));
vi.mock('../../../src/utils/mapsLayers', () => ({
  sortLayers: vi.fn(),
  mapLayerConfigToLayerProps: vi.fn(),
}));
vi.mock('../../../src/utils/getProcessedMapSource', () => ({
  getProcessedMapSource: vi.fn(),
}));

function createRequestCallback(resolve: any, reject: any) {
  return (error: any, response: any) => {
    if (error) reject(error);
    else resolve(response);
  };
}
const requestAsPromise = (opts: any) => {
  return new Promise((resolve, reject) => {
    customMapRequest(opts, createRequestCallback(resolve, reject));
  });
};

describe('mapHandler', () => {
  let mockMapInstance: any;

  beforeEach(() => {
    mockMapInstance = {
      load: vi.fn(),
      addSource: vi.fn(),
      addLayer: vi.fn(),
      render: vi.fn((options: any, callback: any) => {
        callback(null, { buffer: Buffer.from('mock-image-buffer') });
      }),
      release: vi.fn(),
    };
    globalMockMapInstance = mockMapInstance;

    vi.mocked(getData).mockResolvedValue({
      type: 'FeatureCollection',
      features: [],
    });
    vi.mocked(combineBoundaries).mockReturnValue({
      latitude: 40,
      longitude: -3,
    });
    vi.mocked(calculateZoomFromBounds).mockReturnValue(10);
    vi.mocked(sortLayers).mockImplementation((layers) => layers || []);
    vi.mocked(mapLayerConfigToLayerProps).mockImplementation((layer) => ({
      layer: { ...layer, id: layer.id, source: layer.id, type: 'fill' },
    }));
    vi.mocked(getProcessedMapSource).mockImplementation(
      (_id, rawData, _layers) => rawData
    );
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('customMapRequest', () => {
    it('should handle a successful HTTP request', () => {
      const mockResponse = new EventEmitter();
      (mockResponse as any).statusCode = 200;
      vi.mocked(https.get).mockImplementation((_url, _options, callback) => {
        if (callback) {
          callback(mockResponse as any);
        }
        return new EventEmitter() as any;
      });

      const promise = requestAsPromise({ url: 'https://a.tile.url', kind: 2 });

      const chunks = [Buffer.from('test'), Buffer.from('data')];
      chunks.forEach((chunk) => mockResponse.emit('data', chunk));
      mockResponse.emit('end');

      return expect(promise).resolves.toEqual({ data: Buffer.concat(chunks) });
    });

    it('should handle a non-2xx status code', () => {
      const mockResponse = new EventEmitter();
      (mockResponse as any).statusCode = 404;
      vi.mocked(https.get).mockImplementation((_url, _options, callback) => {
        if (callback) {
          callback(mockResponse as any);
        }
        return new EventEmitter() as any;
      });

      const promise = requestAsPromise({ url: 'https://a.tile.url', kind: 2 });

      return expect(promise).rejects.toEqual(
        new Error('Request to https://a.tile.url failed with status code 404')
      );
    });

    it('should handle a request error', () => {
      const mockRequest = new EventEmitter();
      vi.mocked(https.get).mockReturnValue(mockRequest as any);
      const testError = new Error('Network Failure');

      const promise = requestAsPromise({ url: 'https://a.tile.url', kind: 2 });

      mockRequest.emit('error', testError);

      return expect(promise).rejects.toBe(testError);
    });
  });

  describe('renderMap', () => {
    const mockMapData: MapResponse = {
      id: 'map-1',
      name: 'Test Map',
      owner: 'test-user',
      scope: MapScope.PUBLIC,
      description: '',
      map_image: '',
      plots: [],
      style_url: 'style/url/map-1',
      municipalities: [
        {
          id: 'mun1',
          name: 'Mun 1',
          geographicalBoundary: {
            minLatitude: 0,
            minLongitude: 0,
            maxLatitude: 0,
            maxLongitude: 0,
          },
        },
      ],
      layers: [
        {
          id: 'layer-1',
          layerId: 'layer-1-A',
          configuration: { key: 'layer-1-A' },
        },
        {
          id: 'layer-1',
          layerId: 'layer-1-B',
          configuration: { key: 'layer-1-B' },
        },
        {
          id: 'layer-2',
          layerId: 'layer-2',
          configuration: { key: 'layer-2' },
        },
      ],
    };

    it('should render a map successfully', async () => {
      const width = 800;
      const height = 600;

      vi.mocked(getData).mockImplementation(async (id, type) => {
        if (type === DataLayerDataType.BASE) {
          return { sources: {}, layers: [] };
        }
        return { type: 'FeatureCollection', features: [] };
      });

      const buffer = await renderMap(mockMapData, width, height);

      expect(getData).toHaveBeenCalledWith(
        mockMapData.style_url,
        DataLayerDataType.BASE
      );
      expect(getData).toHaveBeenCalledWith(
        mockMapData.layers[0].id,
        DataLayerDataType.GEO
      );
      expect(mockMapInstance.load).toHaveBeenCalled();
      expect(mockMapInstance.addSource).toHaveBeenCalledTimes(2);
      expect(mockMapInstance.addLayer).toHaveBeenCalledTimes(3);
      expect(mockMapInstance.render).toHaveBeenCalled();
      expect(mockMapInstance.release).toHaveBeenCalledTimes(1);
      expect(buffer.toString()).toBe('mock-image-buffer');
    });

    it('should render a map successfully filtering layers', async () => {
      const width = 800;
      const height = 600;

      vi.mocked(getData).mockImplementation(async (id, type) => {
        if (type === DataLayerDataType.BASE) {
          return { sources: {}, layers: [] };
        }
        return { type: 'FeatureCollection', features: [] };
      });

      const buffer = await renderMap(mockMapData, width, height, ['layer-1-A']);

      expect(getData).toHaveBeenCalledWith(
        mockMapData.style_url,
        DataLayerDataType.BASE
      );
      expect(getData).toHaveBeenCalledWith('layer-1', DataLayerDataType.GEO);
      expect(mockMapInstance.load).toHaveBeenCalled();
      expect(mockMapInstance.addSource).toHaveBeenCalledTimes(1);
      expect(mockMapInstance.addLayer).toHaveBeenCalledTimes(1);
      expect(mockMapInstance.render).toHaveBeenCalled();
      expect(mockMapInstance.release).toHaveBeenCalledTimes(1);
      expect(buffer.toString()).toBe('mock-image-buffer');
    });

    it('should release map and reject promise if render fails', async () => {
      const renderError = new Error('Render failed');
      vi.mocked(mockMapInstance.render).mockImplementation(
        (options: any, callback: any) => {
          callback(renderError, null);
        }
      );

      await expect(renderMap(mockMapData, 800, 600)).rejects.toThrow(
        renderError
      );
      expect(mockMapInstance.release).toHaveBeenCalledTimes(1);
    });

    it('should release map and reject promise if getData fails', async () => {
      const dataError = new Error('Could not fetch data');
      vi.mocked(getData).mockRejectedValueOnce(dataError);

      await expect(renderMap(mockMapData, 800, 600)).rejects.toThrow(dataError);
      expect(mockMapInstance.release).toHaveBeenCalledTimes(1);
    });
  });
});
