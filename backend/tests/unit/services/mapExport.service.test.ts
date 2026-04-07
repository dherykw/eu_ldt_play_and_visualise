// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import sharp from 'sharp';

import https from 'node:https';
import { EventEmitter } from 'node:events';
import { IncomingMessage } from 'node:http';
import {
  exportMapAsData,
  exportMapAsImage,
} from '../../../src/services/mapExport.service';
import * as mapService from '../../../src/services/map.service';
import * as dataLayerDataService from '../../../src/services/dataLayerData.service';
import * as mapsLayersUtils from '../../../src/utils/mapsLayers.js';
import { ExportParams } from '../../../src/types/export.type.js';
import { customMapRequest } from '../../../src/utils/mapRender.js';
import { DataLayerDataType } from '../../../src/types/dataLayer.types.js';

vi.mock('../../../src/services/map.service');
vi.mock('../../../src/services/dataLayerData.service');
vi.mock('../../../src/utils/mapsLayers.js');
vi.mock('sharp');
vi.mock('https');
let globalMockMapInstance: any;
function MockMap() {
  return globalMockMapInstance;
}
vi.mock('@maplibre/maplibre-gl-native', () => ({
  default: { Map: MockMap },
  Map: MockMap,
}));
const mockMapId = 'map-id-123';
const mockRawMapBuffer = Buffer.from('raw-pixel-data');
const mockFinalImageBuffer = Buffer.from('final-processed-image');

const mockMapData = {
  id: mockMapId,
  name: 'Test Map',
  owner: 'test-owner',
  scope: 'PUBLIC' as import('../../../src/types/map.types').MapScope,
  description: 'A test map',
  style_url: 'style-1',
  map_image: '',
  layers: [
    {
      id: 'layer-1',
      layerId: 'layer-1-key',
      configuration: {
        name: 'Layer 1',
        color: '#ff0000',
        key: 'layer-1-key',
        visibility: 'true',
      },
    },
    {
      id: 'layer-2',
      layerId: 'layer-2-key',
      configuration: {
        name: 'Layer 2',
        color: '#00ff00',
        key: 'layer-2-key',
        visibility: 'true',
      },
    },
  ],
  plots: [],
  municipalities: [
    {
      geographicalBoundary: {
        minLatitude: 40,
        maxLatitude: 42,
        minLongitude: -4,
        maxLongitude: -2,
      },
      id: 'mun-1',
      name: 'Test Municipality',
    },
  ],
};

describe('mapExport.service', () => {
  let mockMapInstance: any;

  const mockSharpInstance = {
    png: vi.fn().mockReturnThis(),
    jpeg: vi.fn().mockReturnThis(),
    gif: vi.fn().mockReturnThis(),
    composite: vi.fn().mockReturnThis(),
    toBuffer: vi.fn().mockResolvedValue(mockFinalImageBuffer),
  };

  beforeEach(() => {
    mockMapInstance = {
      load: vi.fn(),
      addSource: vi.fn(),
      addLayer: vi.fn(),
      render: vi.fn((options, callback) => {
        callback(null, mockRawMapBuffer);
      }),
      release: vi.fn(),
    };
    globalMockMapInstance = mockMapInstance;
    vi.clearAllMocks();
    vi.mocked(mapService.getMapByIdService).mockResolvedValue(
      mockMapData as any
    );
    vi.mocked(dataLayerDataService.fetchDataLayerData).mockResolvedValue({
      data: { type: 'FeatureCollection', features: [] },
      properties: [],
      errors: [],
      bounds: null,
    });
    vi.mocked(mapsLayersUtils.sortLayers).mockImplementation(
      (layers) => layers
    );
    vi.mocked(mapsLayersUtils.mapLayerConfigToLayerProps).mockReturnValue({
      layer: { id: 'mock-layer', type: 'fill', source: 'mock-source' } as any,
    });
    vi.mocked(sharp).mockReturnValue(mockSharpInstance as any);
  });

  describe('exportMapAsImage', () => {
    it('should fetch map data, style, and layers, then render and process a PNG image', async () => {
      const exportData: ExportParams = {
        format: 'png',
        width: 800,
        height: 600,
        legend: false,
        layers: [],
      };

      const result = await exportMapAsImage(mockMapData, exportData);

      expect(dataLayerDataService.fetchDataLayerData).toHaveBeenCalledTimes(
        1 + mockMapData.layers.length
      );

      expect(mockMapInstance.load).toHaveBeenCalled();
      expect(mockMapInstance.addSource).toHaveBeenCalledTimes(
        mockMapData.layers.length
      );
      expect(mockMapInstance.addLayer).toHaveBeenCalledTimes(
        mockMapData.layers.length
      );

      expect(mockMapInstance.render).toHaveBeenCalled();
      expect(mockMapInstance.release).toHaveBeenCalled();

      expect(sharp).toHaveBeenCalledWith(expect.any(Buffer), {
        raw: {
          width: exportData.width,
          height: exportData.height,
          channels: 4,
        },
      });
      expect(mockSharpInstance.png).toHaveBeenCalled();
      expect(mockSharpInstance.toBuffer).toHaveBeenCalled();
      expect(mockSharpInstance.composite).not.toHaveBeenCalled();

      expect(result).toEqual(mockFinalImageBuffer);
    });

    it('should include a legend when exportData.legend is true', async () => {
      const exportData: ExportParams = {
        format: 'png',
        width: 800,
        height: 600,
        legend: true,
        layers: [],
      };

      await exportMapAsImage(mockMapData, exportData);

      expect(sharp).toHaveBeenCalledTimes(2);
      expect(mockSharpInstance.composite).toHaveBeenCalledWith(
        expect.any(Array)
      );
    });

    it('should filter layers by layerId when generating legend with onlyLayers', async () => {
      const mapWithMixedLayers = {
        ...mockMapData,
        layers: [
          {
            id: 'layer-1',
            layerId: 'layer-1-key',
            configuration: {
              name: 'Layer 1',
              color: '#ff0000',
              visibility: 'true',
            },
          },
          {
            id: 'layer-2',
            layerId: 'layer-2-key',
            configuration: {
              name: 'Layer 2',
              color: '#00ff00',
              visibility: 'true',
            },
          },
          {
            id: 'layer-3',
            layerId: null,
            configuration: {
              name: 'Layer without layerId',
              color: '#0000ff',
              visibility: 'true',
            },
          },
        ],
      };

      const exportData: ExportParams = {
        format: 'png',
        width: 800,
        height: 600,
        legend: true,
        layers: ['layer-1-key'],
      };

      await exportMapAsImage(mapWithMixedLayers as any, exportData);

      expect(sharp).toHaveBeenCalledTimes(2);
      expect(mockSharpInstance.composite).toHaveBeenCalled();
    });

    it('should generate a JPEG image when format is "jpeg"', async () => {
      const exportData: ExportParams = {
        format: 'jpeg',
        width: 800,
        height: 600,
        legend: false,
        layers: [],
      };

      await exportMapAsImage(mockMapData, exportData);

      expect(mockSharpInstance.jpeg).toHaveBeenCalled();
    });

    it('should generate a GIF image when format is "gif"', async () => {
      const exportData: ExportParams = {
        format: 'gif',
        width: 800,
        height: 600,
        legend: false,
        layers: [],
      };

      await exportMapAsImage(mockMapData, exportData);

      expect(mockSharpInstance.gif).toHaveBeenCalled();
    });

    it('should generate an SVG wrapper when format is "svg"', async () => {
      const exportData: ExportParams = {
        format: 'svg',
        width: 800,
        height: 600,
        legend: false,
        layers: [],
      };

      const result = await exportMapAsImage(mockMapData, exportData);

      expect(mockSharpInstance.png).toHaveBeenCalled();
      const resultString = result.toString('utf-8');
      expect(resultString).toContain('<svg');
      expect(resultString).toContain(
        '<image xlink:href="data:image/png;base64,'
      );
    });

    it('should throw an error if map data is not found', async () => {
      vi.mocked(mapService.getMapByIdService).mockResolvedValue(null);
      const exportData: ExportParams = {
        format: 'png',
        width: 800,
        height: 600,
        legend: false,
        layers: [],
      };

      await expect(exportMapAsImage(null, exportData)).rejects.toThrow(
        'map not found'
      );
    });

    it('should only render specified layers', async () => {
      const onlyLayers = ['layer-1-key'];
      const exportData: ExportParams = {
        format: 'png',
        width: 800,
        height: 600,
        legend: false,
        layers: onlyLayers,
      };

      await exportMapAsImage(mockMapData, exportData);

      expect(dataLayerDataService.fetchDataLayerData).toHaveBeenCalledWith(
        'style-1',
        expect.any(Object),
        DataLayerDataType.BASE
      );
      expect(dataLayerDataService.fetchDataLayerData).toHaveBeenCalledWith(
        'layer-1',
        expect.any(Object),
        DataLayerDataType.GEO
      );
      expect(dataLayerDataService.fetchDataLayerData).not.toHaveBeenCalledWith(
        'layer-2',
        expect.any(Object),
        DataLayerDataType.GEO
      );
      expect(dataLayerDataService.fetchDataLayerData).toHaveBeenCalledTimes(2);

      expect(mockMapInstance.addSource).toHaveBeenCalledTimes(1);
      expect(mockMapInstance.addSource).toHaveBeenCalledWith(
        'layer-1',
        expect.any(Object)
      );
      expect(mockMapInstance.addLayer).toHaveBeenCalledTimes(1);
      expect(mockMapInstance.addLayer).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'mock-layer' })
      );

      expect(mockMapInstance.load).toHaveBeenCalled();
      expect(mockMapInstance.render).toHaveBeenCalled();
      expect(mockMapInstance.release).toHaveBeenCalled();
      expect(sharp).toHaveBeenCalled();
    });
  });

  describe('customMapRequest and HTTP handlers', () => {
    let mockResponse: EventEmitter & { statusCode?: number };
    let mockRequest: EventEmitter;

    beforeEach(() => {
      mockResponse = new EventEmitter();
      mockResponse.statusCode = 200;

      mockRequest = new EventEmitter();

      vi.mocked(https.get).mockImplementation((url, options, callback) => {
        if (callback) {
          callback(mockResponse as IncomingMessage);
        }
        return mockRequest as any;
      });
    });

    it('customMapRequest should call https.get and handle a successful response', () => {
      const callback = vi.fn();
      const requestParams = { url: 'https://example.com/tile.pbf', kind: 2 };
      const responseData = Buffer.from('tile-data');

      customMapRequest(requestParams, callback);

      mockResponse.emit('data', responseData);
      mockResponse.emit('end');

      expect(https.get).toHaveBeenCalledWith(
        requestParams.url,
        expect.any(Object),
        expect.any(Function)
      );
      expect(callback).toHaveBeenCalledWith(undefined, { data: responseData });
    });

    it('customMapRequest should handle an HTTP error status code', () => {
      const callback = vi.fn();
      const requestParams = { url: 'https://example.com/tile.pbf', kind: 2 };

      mockResponse.statusCode = 404;

      customMapRequest(requestParams, callback);

      expect(callback).toHaveBeenCalledWith(expect.any(Error));
      expect(callback.mock.calls[0][0].message).toContain('status code 404');
    });

    it('customMapRequest should handle a request error event', () => {
      const callback = vi.fn();
      const requestParams = { url: 'https://example.com/tile.pbf', kind: 2 };
      const requestError = new Error('Network error');

      vi.mocked(https.get).mockReturnValue(mockRequest as any);

      customMapRequest(requestParams, callback);

      mockRequest.emit('error', requestError);

      expect(callback).toHaveBeenCalledWith(requestError);
    });
  });

  describe('exportMapAsData', () => {
    const mockGeoJsonLayer1 = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [10, 20] },
          properties: { id: 'feature-1' },
        },
      ],
    };

    const mockGeoJsonLayer2 = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [0, 0],
                [1, 1],
                [0, 1],
                [0, 0],
              ],
            ],
          },
          properties: { id: 'feature-2' },
        },
      ],
    };

    const mockMapDataWithDuplicateLayers = {
      ...mockMapData,
      layers: [
        ...mockMapData.layers,
        {
          id: 'layer-1',
          configuration: { name: 'Layer 1 Duplicate', color: '#ff0000' },
        },
      ],
    };

    beforeEach(() => {
      vi.mocked(mapService.getMapByIdService).mockResolvedValue(
        mockMapDataWithDuplicateLayers as any
      );

      vi.mocked(dataLayerDataService.fetchDataLayerData).mockImplementation(
        async (layerId) => {
          if (layerId === 'layer-1') {
            return {
              data: mockGeoJsonLayer1,
              properties: [],
              errors: [],
              bounds: null,
            };
          }
          if (layerId === 'layer-2') {
            return {
              data: mockGeoJsonLayer2,
              properties: [],
              errors: [],
              bounds: null,
            };
          }
          return {
            data: { type: 'FeatureCollection', features: [] },
            properties: [],
            errors: [],
            bounds: null,
          };
        }
      );
    });

    it('should fetch map, process unique layers, and combine their GeoJSON data', async () => {
      const result = await exportMapAsData(mockMapData);

      expect(mapsLayersUtils.sortLayers).toHaveBeenCalledWith(
        mockMapData.layers
      );

      expect(dataLayerDataService.fetchDataLayerData).toHaveBeenCalledTimes(2);
      expect(dataLayerDataService.fetchDataLayerData).toHaveBeenCalledWith(
        'layer-1',
        expect.any(Object),
        'geo'
      );
      expect(dataLayerDataService.fetchDataLayerData).toHaveBeenCalledWith(
        'layer-2',
        expect.any(Object),
        'geo'
      );

      expect(result.type).toBe('FeatureCollection');
      expect(result.features).toHaveLength(2);
      expect(result.features).toEqual([
        ...mockGeoJsonLayer1.features,
        ...mockGeoJsonLayer2.features,
      ]);
    });

    it('should return an empty FeatureCollection if map layers have no data', async () => {
      vi.mocked(dataLayerDataService.fetchDataLayerData).mockResolvedValue({
        data: { type: 'FeatureCollection', features: [] },
        properties: [],
        errors: [],
        bounds: null,
      });

      const result = await exportMapAsData(mockMapData);

      expect(dataLayerDataService.fetchDataLayerData).toHaveBeenCalledTimes(2);
      expect(result.type).toBe('FeatureCollection');
      expect(result.features).toHaveLength(0);
    });

    it('should skip layers with no data and only include layers with valid data', async () => {
      vi.mocked(dataLayerDataService.fetchDataLayerData).mockImplementation(
        async (layerId) => {
          if (layerId === 'layer-1') {
            return {
              data: mockGeoJsonLayer1,
              properties: [],
              errors: [],
              bounds: null,
            };
          }
          if (layerId === 'layer-2') {
            // Simulate no data for layer-2
            return {
              data: null,
              properties: [],
              errors: [],
              bounds: null,
            };
          }
          return {
            data: { type: 'FeatureCollection', features: [] },
            properties: [],
            errors: [],
            bounds: null,
          };
        }
      );

      const result = await exportMapAsData(mockMapData);

      expect(dataLayerDataService.fetchDataLayerData).toHaveBeenCalledTimes(2);
      expect(result.type).toBe('FeatureCollection');
      // Only features from layer-1 should be included
      expect(result.features).toHaveLength(1);
      expect(result.features).toEqual(mockGeoJsonLayer1.features);
    });

    it('should throw an error if the map is not found', async () => {
      vi.mocked(mapService.getMapByIdService).mockResolvedValue(null);

      await expect(exportMapAsData(null)).rejects.toThrow('map not found');
    });
  });
});
