// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { describe, expect, it } from 'vitest';
import {
  toReportResponse,
  toReportWithMapResponse,
} from '../../../src/utils/report.mapper.js';
import { MapScope } from '../../../src/types/map.types.js';

const TEST_REPORT_FREQUENCY =
  'DTSTART:20251210T100000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20360210T225959Z';
const TEST_NEXT_RUN = new Date('2025-12-10T10:00:00Z');

describe('toReportResponse', () => {
  it('should map report with dataValues correctly', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        map_id: 'map-123',
        scope: MapScope.PUBLIC,
        layers: ['layer-key-1', 'layer-key-2'],
        plots: ['plot-uuid-1', 'plot-uuid-2'],
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      map_id: 'map-123',
      owner: 'user-123',
      scope: MapScope.PUBLIC,
      layers: ['layer-key-1', 'layer-key-2'],
      plots: ['plot-uuid-1', 'plot-uuid-2'],
      frecuency: TEST_REPORT_FREQUENCY,
      next_run: TEST_NEXT_RUN,
      instances: 0,
      createdAt: undefined,
      updatedAt: undefined,
    });
  });

  it('should map report without dataValues correctly', () => {
    const mockReport = {
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      owner_id: 'user-123',
      map_id: 'map-123',
      scope: MapScope.RESTRICTED,
      layers: ['layer-key-3'],
      plots: ['plot-uuid-3', 'plot-uuid-4'],
      frecuency: TEST_REPORT_FREQUENCY,
      next_run: TEST_NEXT_RUN,
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      map_id: 'map-123',
      owner: 'user-123',
      scope: MapScope.RESTRICTED,
      layers: ['layer-key-3'],
      plots: ['plot-uuid-3', 'plot-uuid-4'],
      frecuency: TEST_REPORT_FREQUENCY,
      next_run: TEST_NEXT_RUN,
      instances: 0,
      createdAt: undefined,
      updatedAt: undefined,
    });
  });

  it('should handle report with mixed dataValues and direct properties', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        scope: MapScope.PRIVATE,
        next_run: TEST_NEXT_RUN,
      },
      owner_id: 'user-123',
      map_id: 'map-123',
      layers: ['layer-key-1'],
      plots: ['plot-uuid-1'],
      frecuency: 'daily',
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      map_id: 'map-123',
      owner: 'user-123',
      scope: MapScope.PRIVATE,
      layers: ['layer-key-1'],
      plots: ['plot-uuid-1'],
      frecuency: 'daily',
      next_run: TEST_NEXT_RUN,
      instances: 0,
      createdAt: undefined,
      updatedAt: undefined,
    });
  });

  it('should handle null or undefined report gracefully', () => {
    const result1 = toReportResponse(null as any);
    const result2 = toReportResponse(undefined as any);

    expect(result1).toEqual({
      id: undefined,
      name: undefined,
      description: undefined,
      owner: undefined,
      scope: undefined,
      layers: [],
      plots: [],
      frecuency: undefined,
      instances: 0,
      next_run: null,
    });

    expect(result2).toEqual({
      id: undefined,
      name: undefined,
      description: undefined,
      owner: undefined,
      scope: undefined,
      layers: [],
      plots: [],
      frecuency: undefined,
      instances: 0,
      next_run: null,
    });
  });

  it('should handle report with null or undefined values', () => {
    const mockReport = {
      dataValues: {
        id: null,
        name: null,
        description: null,
        owner_id: null,
        map_id: null,
        scope: null,
        layers: null,
        plots: null,
        frecuency: null,
        instances: null,
        next_run: TEST_NEXT_RUN,
      },
    } as any;

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: undefined,
      name: undefined,
      description: undefined,
      owner: undefined,
      scope: undefined,
      layers: [],
      plots: [],
      frecuency: undefined,
      instances: 0,
      next_run: TEST_NEXT_RUN,
    });
  });

  it('should prioritize dataValues over direct properties', () => {
    const mockReport = {
      dataValues: {
        id: 'dataValues-id',
        name: 'dataValues-name',
        description: 'dataValues-description',
        owner_id: 'dataValues-owner',
        map_id: 'dataValues-map',
        scope: MapScope.PUBLIC,
        layers: ['dataValues-layer'],
        plots: ['dataValues-plot'],
        frecuency: 'dataValues-frecuency',
        next_run: TEST_NEXT_RUN,
      },
      id: 'direct-id',
      name: 'direct-name',
      description: 'direct-description',
      owner_id: 'direct-owner',
      map_id: 'direct-map',
      scope: MapScope.PRIVATE,
      layers: ['direct-layer'],
      plots: ['direct-plot'],
      frecuency: 'direct-frecuency',
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'dataValues-id',
      name: 'dataValues-name',
      description: 'dataValues-description',
      map_id: 'dataValues-map',
      owner: 'dataValues-owner',
      scope: MapScope.PUBLIC,
      layers: ['dataValues-layer'],
      plots: ['dataValues-plot'],
      frecuency: 'dataValues-frecuency',
      instances: 0,
      next_run: TEST_NEXT_RUN,
      createdAt: undefined,
      updatedAt: undefined,
    });
  });

  it('should handle report with only some properties defined', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        owner_id: 'user-123',
        scope: MapScope.RESTRICTED,
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: undefined,
      owner: 'user-123',
      scope: MapScope.RESTRICTED,
      layers: [],
      plots: [],
      frecuency: TEST_REPORT_FREQUENCY,
      next_run: TEST_NEXT_RUN,
      instances: 0,
    });
  });

  it('should handle report with undefined dataValues properties', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: undefined,
        description: 'Test Description',
        owner_id: 'user-123',
        map_id: undefined,
        scope: MapScope.PUBLIC,
        layers: undefined,
        plots: undefined,
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: undefined,
      description: 'Test Description',
      owner: 'user-123',
      scope: MapScope.PUBLIC,
      layers: [],
      plots: [],
      frecuency: TEST_REPORT_FREQUENCY,
      next_run: TEST_NEXT_RUN,
      instances: 0,
    });
  });

  it('should handle empty report object', () => {
    const mockReport = {};

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: undefined,
      name: undefined,
      description: undefined,
      owner: undefined,
      scope: undefined,
      layers: [],
      plots: [],
      frecuency: undefined,
      instances: 0,
      next_run: null,
    });
  });

  it('should use default empty arrays for layers and plots when not provided', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        scope: MapScope.PUBLIC,
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
    };

    const result = toReportResponse(mockReport);

    expect(result.layers).toEqual([]);
    expect(result.plots).toEqual([]);
    expect(Array.isArray(result.layers)).toBe(true);
    expect(Array.isArray(result.plots)).toBe(true);
    expect(result.layers).toHaveLength(0);
    expect(result.plots).toHaveLength(0);
  });

  it('should handle PRIVATE scope correctly', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        scope: MapScope.PRIVATE,
        layers: [],
        plots: [],
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
    };

    const result = toReportResponse(mockReport);

    expect(result.scope).toBe(MapScope.PRIVATE);
  });

  it('should handle RESTRICTED scope correctly', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        scope: MapScope.RESTRICTED,
        layers: [],
        plots: [],
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
    };

    const result = toReportResponse(mockReport);

    expect(result.scope).toBe(MapScope.RESTRICTED);
  });

  it('should handle PUBLIC scope correctly', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        scope: MapScope.PUBLIC,
        layers: [],
        plots: [],
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
    };

    const result = toReportResponse(mockReport);

    expect(result.scope).toBe(MapScope.PUBLIC);
  });

  it('should handle layers and plots as arrays of strings', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        scope: MapScope.PUBLIC,
        layers: ['layer-1', 'layer-2'],
        plots: ['plot-1', 'plot-2'],
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
    };

    const result = toReportResponse(mockReport);

    expect(result.layers).toHaveLength(2);
    expect(result.plots).toHaveLength(2);
    expect(result.layers).toEqual(['layer-1', 'layer-2']);
    expect(result.plots).toEqual(['plot-1', 'plot-2']);
  });

  it('should fall back to report.layers when dataValues.layers is null', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        scope: MapScope.PUBLIC,
        layers: null,
        plots: null,
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
      layers: ['fallback-layer'],
      plots: ['fallback-plot'],
    } as any;

    const result = toReportResponse(mockReport);

    expect(result.layers).toEqual(['fallback-layer']);
    expect(result.plots).toEqual(['fallback-plot']);
  });

  it('should fall back to empty arrays when both dataValues and direct layers/plots are null', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        scope: MapScope.PUBLIC,
        layers: null,
        plots: null,
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
      layers: null,
      plots: null,
    } as any;

    const result = toReportResponse(mockReport);

    expect(result.layers).toEqual([]);
    expect(result.plots).toEqual([]);
  });

  it('should handle report without dataValues and with null layers/plots', () => {
    const mockReport = {
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      owner_id: 'user-123',
      scope: MapScope.PUBLIC,
      layers: null,
      plots: null,
      frecuency: TEST_REPORT_FREQUENCY,
      next_run: TEST_NEXT_RUN,
    } as any;

    const result = toReportResponse(mockReport);

    expect(result.layers).toEqual([]);
    expect(result.plots).toEqual([]);
  });
});

describe('toReportWithMapResponse', () => {
  it('should map report with map data correctly', () => {
    const mockMap = {
      dataValues: {
        id: 'map-123',
        name: 'Test Map',
        description: 'Map Description',
      },
    };
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        map_id: 'map-123',
        scope: MapScope.PUBLIC,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: TEST_REPORT_FREQUENCY,
        map: mockMap,
        next_run: TEST_NEXT_RUN,
      },
    };

    const mockMapDatalayers = [
      {
        map_id: 'map-123',
        datalayer_id: 'layer-1',
        key: 'key-1',
        configuration: { key: 'key-1', color: '#ff0000', interactive: 'true' },
      },
      {
        map_id: 'map-123',
        datalayer_id: 'layer-2',
        key: 'key-2',
        configuration: { key: 'key-2', color: '#00ff00', interactive: 'false' },
      },
    ];
    const mockMapPlots = [
      {
        map_id: 'map-123',
        plot_id: 'plot-1',
        configuration: {
          key: 'plot-key-1',
          color: '#0000ff',
          interactive: 'true',
        },
      },
      {
        map_id: 'map-123',
        plot_id: 'plot-2',
        configuration: {
          key: 'plot-key-2',
          color: '#ffff00',
          interactive: 'false',
        },
      },
    ];
    const result = toReportWithMapResponse(
      mockReport,
      mockMapDatalayers,
      mockMapPlots
    );

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      map_id: 'map-123',
      owner: 'user-123',
      scope: MapScope.PUBLIC,
      layers: ['layer-1'],
      plots: ['plot-1'],
      frecuency: TEST_REPORT_FREQUENCY,
      next_run: TEST_NEXT_RUN,
      map: {
        layers: mockMapDatalayers,
        plots: mockMapPlots,
      },
      instances: 0,
      createdAt: undefined,
      updatedAt: undefined,
    });

    expect(result.map.layers).toEqual(mockMapDatalayers);
    expect(result.map.plots).toEqual(mockMapPlots);
  });

  it('should map report without map data correctly', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        map_id: 'map-123',
        scope: MapScope.PUBLIC,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
    };

    const mockMapDatalayers = [
      {
        map_id: 'map-123',
        datalayer_id: 'layer-1',
        key: 'key-1',
        configuration: {
          key: 'key-1',
          name: 'Test Layer 1',
          type: 'circle',
          color: '#d0021bff',
          opacity: '100',
          visibility: 'true',
          interactive: 'true',
        },
      },
      {
        map_id: 'map-123',
        datalayer_id: 'layer-2',
        key: 'key-2',
        configuration: {
          key: 'key-2',
          name: 'Test Layer 2',
          type: 'symbol',
          color: '#00ff00ff',
          opacity: '80',
          visibility: 'false',
          interactive: 'false',
        },
      },
    ];
    const mockMapPlots = [
      {
        map_id: 'map-123',
        plot_id: 'plot-1',
        configuration: {
          key: 'plot-plot-1',
          name: 'Test Plot 1',
          visibility: 'true',
          dataLayerId: 'layer-1',
        },
      },
      {
        map_id: 'map-123',
        plot_id: 'plot-2',
        configuration: {
          key: 'plot-plot-2',
          name: 'Test Plot 2',
          visibility: 'false',
          dataLayerId: 'layer-2',
        },
      },
    ];
    const result = toReportWithMapResponse(
      mockReport,
      mockMapDatalayers,
      mockMapPlots
    );

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      map_id: 'map-123',
      owner: 'user-123',
      scope: MapScope.PUBLIC,
      layers: ['layer-1'],
      plots: ['plot-1'],
      frecuency: TEST_REPORT_FREQUENCY,
      next_run: TEST_NEXT_RUN,
      map: {
        layers: mockMapDatalayers,
        plots: mockMapPlots,
      },
      instances: 0,
      createdAt: undefined,
      updatedAt: undefined,
    });
  });

  it('should handle null or undefined report gracefully', () => {
    const result1 = toReportWithMapResponse(null as any, [], []);
    const result2 = toReportWithMapResponse(undefined as any, [], []);

    expect(result1).toEqual({
      id: undefined,
      name: undefined,
      description: undefined,
      owner: undefined,
      scope: undefined,
      layers: [],
      plots: [],
      frecuency: undefined,
      next_run: null,
      map: {
        layers: [],
        plots: [],
      },
      instances: 0,
    });

    expect(result2).toEqual({
      id: undefined,
      name: undefined,
      description: undefined,
      owner: undefined,
      scope: undefined,
      layers: [],
      plots: [],
      frecuency: undefined,
      next_run: null,
      map: {
        layers: [],
        plots: [],
      },
      instances: 0,
    });
  });

  it('should include map dataValues in response', () => {
    const mockMap = {
      dataValues: {
        id: 'map-456',
        name: 'Custom Map',
        description: 'Custom Description',
        customField: 'customValue',
      },
    };
    const mockReport = {
      dataValues: {
        id: 'report-456',
        name: 'Report with Custom Map',
        description: 'Report Description',
        owner_id: 'user-456',
        map_id: 'map-456',
        scope: MapScope.PRIVATE,
        layers: [],
        plots: [],
        frecuency: 'daily',
        map: mockMap,
        next_run: TEST_NEXT_RUN,
      },
    };

    const result = toReportWithMapResponse(mockReport, [], []);

    expect(result.map).toEqual({
      layers: [],
      plots: [],
    });

    expect(result.map.layers).toEqual([]);
    expect(result.map.plots).toEqual([]);
  });

  it('should handle empty map dataValues', () => {
    const mockReport = {
      dataValues: {
        id: 'report-789',
        name: 'Report Name',
        description: 'Report Description',
        owner_id: 'user-789',
        map_id: 'map-789',
        scope: MapScope.RESTRICTED,
        layers: ['layer-a'],
        plots: ['plot-a'],
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
    };

    const mockMapDatalayers = [
      {
        map_id: 'map-123',
        datalayer_id: 'map-layer-1',
        key: 'key-1',
        configuration: {
          key: 'key-1',
          name: 'Empty Map Layer',
          type: 'fill',
          color: '#ff0000ff',
          opacity: '50',
          visibility: 'true',
          interactive: 'true',
        },
      },
    ];
    const mockMapPlots = [
      {
        map_id: 'map-123',
        plot_id: 'map-plot-1',
        configuration: {
          key: 'plot-map-plot-1',
          name: 'Empty Map Plot',
          visibility: 'true',
          dataLayerId: 'map-layer-1',
        },
      },
    ];

    const result = toReportWithMapResponse(
      mockReport,
      mockMapDatalayers,
      mockMapPlots
    );

    expect(result.map).toEqual({
      layers: mockMapDatalayers,
      plots: mockMapPlots,
    });
  });

  it('should spread map dataValues properties into map response', () => {
    const mockMap = {
      dataValues: {
        id: 'map-999',
        name: 'Spread Test Map',
        owner_id: 'owner-999',
        description: 'Should be spread',
        style_url: 'style-url-999',
      },
    } as any;
    const mockReport = {
      dataValues: {
        id: 'report-999',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-999',
        scope: MapScope.PUBLIC,
        layers: ['layer-x'],
        plots: ['plot-y'],
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
      map: mockMap,
    };

    const mockMapDatalayers = [
      {
        map_id: 'map-999',
        datalayer_id: 'layer-x',
        key: 'key-x',
        configuration: {
          key: 'key-x',
          name: 'Spread Test Layer',
          type: 'line',
          color: '#0000ffff',
          opacity: '90',
          visibility: 'true',
          interactive: 'true',
        },
      },
    ];
    const mockMapPlots = [
      {
        map_id: 'map-999',
        plot_id: 'plot-y',
        configuration: {
          key: 'plot-plot-y',
          name: 'Spread Test Plot',
          visibility: 'true',
          dataLayerId: 'layer-x',
        },
      },
    ];

    const result = toReportWithMapResponse(
      mockReport,
      mockMapDatalayers,
      mockMapPlots
    );

    expect((result.map as any).id).toBe('map-999');
    expect((result.map as any).name).toBe('Spread Test Map');
    expect((result.map as any).description).toBe('Should be spread');
    expect(result.map.layers).toEqual(mockMapDatalayers);
    expect(result.map.plots).toEqual(mockMapPlots);
  });

  it('should handle empty mapDatalayers and mapPlots arrays', () => {
    const mockReport = {
      dataValues: {
        id: 'report-empty',
        name: 'Empty Report',
        description: 'Empty Description',
        owner_id: 'user-empty',
        scope: MapScope.PUBLIC,
        layers: [],
        plots: [],
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
    };

    const result = toReportWithMapResponse(mockReport, [], []);

    expect(result.map.layers).toEqual([]);
    expect(result.map.plots).toEqual([]);
    expect(Array.isArray(result.map.layers)).toBe(true);
    expect(Array.isArray(result.map.plots)).toBe(true);
  });

  it('should preserve MapDatalayerData structure', () => {
    const mockReport = {
      dataValues: {
        id: 'report-struct',
        name: 'Structure Test',
        description: 'Test Description',
        owner_id: 'user-struct',
        scope: MapScope.PUBLIC,
        layers: ['layer-s'],
        plots: [],
        frecuency: 'daily',
        next_run: TEST_NEXT_RUN,
      },
    };

    const mockMapDatalayers = [
      {
        map_id: 'map-s',
        datalayer_id: 'datalayer-s',
        key: 'unique-key',
        configuration: { setting1: 'value1', setting2: 'value2' },
      },
    ];

    const result = toReportWithMapResponse(mockReport, mockMapDatalayers, []);

    expect(result.map.layers[0]).toHaveProperty('map_id');
    expect(result.map.layers[0]).toHaveProperty('datalayer_id');
    expect(result.map.layers[0]).toHaveProperty('key');
    expect(result.map.layers[0]).toHaveProperty('configuration');
    expect(result.map.layers[0].configuration).toEqual({
      setting1: 'value1',
      setting2: 'value2',
    });
  });

  it('should preserve MapPlotData structure', () => {
    const mockReport = {
      dataValues: {
        id: 'report-plot-struct',
        name: 'Plot Structure Test',
        description: 'Test Description',
        owner_id: 'user-plot',
        scope: MapScope.PUBLIC,
        layers: [],
        plots: ['plot-s'],
        frecuency: TEST_REPORT_FREQUENCY,
        next_run: TEST_NEXT_RUN,
      },
    };

    const mockMapPlots = [
      {
        map_id: 'map-p',
        plot_id: 'plot-unique',
        configuration: { plotSetting: 'plotValue' },
      },
    ];

    const result = toReportWithMapResponse(mockReport, [], mockMapPlots);

    expect(result.map.plots[0]).toHaveProperty('map_id');
    expect(result.map.plots[0]).toHaveProperty('plot_id');
    expect(result.map.plots[0]).toHaveProperty('configuration');
    expect(result.map.plots[0].configuration).toEqual({
      plotSetting: 'plotValue',
    });
  });
});
