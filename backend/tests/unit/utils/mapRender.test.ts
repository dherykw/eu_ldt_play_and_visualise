// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { EventEmitter } from 'node:events';
import https from 'node:https';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataLayerDataType } from '../../../src/types/dataLayer.types';
import { MapScope } from '../../../src/types/map.types';
import { getProcessedMapSource } from '../../../src/utils/getProcessedMapSource';
import {
  calculateZoomFromBounds,
  combineBoundaries,
  getData,
} from '../../../src/utils/mapExport';
import {
  BLANK_STYLE,
  customMapRequest,
  getBatchExecutionId,
  getFilteredLayers,
  loadBaseStyle,
  renderMap,
} from '../../../src/utils/mapRender';
import { MapResponse } from '../../../src/utils/maps.mapper';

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

  describe('loadBaseStyle', () => {
    it('should return the style when getData returns a valid object', async () => {
      const mockStyle = {
        version: 8,
        sources: { osm: { type: 'raster', tiles: ['https://tile.url'] } },
        layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
      };

      vi.mocked(getData).mockResolvedValueOnce(mockStyle);

      const result = await loadBaseStyle('https://style.url');

      expect(getData).toHaveBeenCalledWith(
        'https://style.url',
        DataLayerDataType.BASE
      );
      expect(result).toEqual(mockStyle);
    });

    it('should return BLANK_STYLE when getData returns null', async () => {
      vi.mocked(getData).mockResolvedValueOnce(null);

      const result = await loadBaseStyle('https://invalid.url');

      expect(result).toEqual(BLANK_STYLE);
    });

    it('should return BLANK_STYLE when getData returns a non-object', async () => {
      vi.mocked(getData).mockResolvedValueOnce('not an object' as any);

      const result = await loadBaseStyle('https://invalid.url');

      expect(result).toEqual(BLANK_STYLE);
    });

    it('should return BLANK_STYLE when getData throws an error', async () => {
      const mockError = new Error('Network error');
      vi.mocked(getData).mockRejectedValueOnce(mockError);

      const result = await loadBaseStyle('https://error.url');

      expect(result).toEqual(BLANK_STYLE);
    });

    it('should return BLANK_STYLE when getData returns undefined', async () => {
      vi.mocked(getData).mockResolvedValueOnce(undefined);

      const result = await loadBaseStyle('https://undefined.url');

      expect(result).toEqual(BLANK_STYLE);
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
      actions: {
        readOnly: false,
        reports: true,
      },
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
        DataLayerDataType.GEO,
        undefined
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
      expect(getData).toHaveBeenCalledWith('layer-1', DataLayerDataType.GEO, undefined);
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

    it('should use blank style and render successfully when base layer getData fails', async () => {
      const dataError = new Error('Could not fetch base layer');

      vi.mocked(getData).mockImplementation(async (id, type) => {
        if (type === DataLayerDataType.BASE) {
          throw dataError;
        }
        return { type: 'FeatureCollection', features: [] };
      });

      const buffer = await renderMap(mockMapData, 800, 600);

      expect(buffer.toString()).toBe('mock-image-buffer');
      expect(mockMapInstance.load).toHaveBeenCalledWith(BLANK_STYLE);
      expect(mockMapInstance.release).toHaveBeenCalledTimes(1);
    });

    it('should release map and reject promise if getData fails for a data layer', async () => {
      const dataError = new Error('Could not fetch data layer');

      vi.mocked(getData).mockImplementation(async (id, type) => {
        if (type === DataLayerDataType.BASE) {
          return { sources: {}, layers: [] };
        }
        throw dataError;
      });

      await expect(renderMap(mockMapData, 800, 600)).rejects.toThrow(dataError);
      expect(mockMapInstance.release).toHaveBeenCalledTimes(1);
    });
  });

  describe('getFilteredLayers', () => {
    it('should filter layers by base layerId ignoring batch suffix and return all layers when onlyLayers is empty', () => {
      const layers: MapResponse['layers'] = [
        {
          id: 'layer-1',
          layerId: 'uuid-1',
          configuration: { key: 'key-1' },
        },
        {
          id: 'layer-2',
          layerId: 'uuid-2::batch-1',
          configuration: { key: 'key-2' },
        },
        {
          id: 'layer-3',
          configuration: { key: 'key-3' },
        } as any,
      ];

      const resultEmpty = getFilteredLayers(layers, []);
      expect(resultEmpty).toEqual(layers);

      const resultWithBatch = getFilteredLayers(layers, ['uuid-2::batch-1']);
      expect(resultWithBatch).toHaveLength(1);
      expect(resultWithBatch[0].layerId).toBe('uuid-2::batch-1');

      const resultWithoutBatch = getFilteredLayers(layers, ['uuid-2']);
      expect(resultWithoutBatch).toHaveLength(1);
      expect(resultWithoutBatch[0].layerId).toBe('uuid-2::batch-1');

      const resultWithInvalidLayer = getFilteredLayers(layers, ['uuid-1', 'uuid-3']);
      expect(resultWithInvalidLayer).toHaveLength(1);
      expect(resultWithInvalidLayer[0].layerId).toBe('uuid-1');
    });
  });

  describe('getBatchExecutionId', () => {
    it('should return batch from onlyLayers when specified, otherwise use layer configuration batch', () => {
      const layerWithBatch: MapResponse['layers'][number] = {
        id: 'layer-1',
        layerId: 'uuid-1',
        configuration: { key: 'key-1', batchExecutionId: 'batch-original' },
      };

      const layerWithoutBatch: MapResponse['layers'][number] = {
        id: 'layer-2',
        layerId: 'uuid-2',
        configuration: { key: 'key-2' },
      };

      const batchOverride = getBatchExecutionId(layerWithBatch, ['uuid-1::batch-override']);
      expect(batchOverride).toBe('batch-override');

      const batchOriginal = getBatchExecutionId(layerWithBatch, ['uuid-1']);
      expect(batchOriginal).toBe('batch-original');

      const noBatch = getBatchExecutionId(layerWithoutBatch, []);
      expect(noBatch).toBeUndefined();

      const noBatchWithIdNoBatch = getBatchExecutionId(layerWithoutBatch, ['uuid-2']);
      expect(noBatchWithIdNoBatch).toBeUndefined();
    });
  });
});
