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

describe('toReportResponse', () => {
  it('should map report with dataValues correctly', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        map_id: 'map-123',
        scope: 'PUBLIC',
        layers: ['layer-key-1', 'layer-key-2'],
        plots: ['plot-uuid-1', 'plot-uuid-2'],
        frecuency: 'weekly',
      },
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      owner: 'user-123',
      scope: 'PUBLIC',
      layers: ['layer-key-1', 'layer-key-2'],
      plots: ['plot-uuid-1', 'plot-uuid-2'],
      frecuency: 'weekly',
      instances: 0,
    });
  });

  it('should map report without dataValues correctly', () => {
    const mockReport = {
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      owner_id: 'user-123',
      map_id: 'map-123',
      scope: 'RESTRICTED',
      layers: ['layer-key-3'],
      plots: ['plot-uuid-3', 'plot-uuid-4'],
      frecuency: 'monthly',
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      owner: 'user-123',
      scope: 'RESTRICTED',
      layers: ['layer-key-3'],
      plots: ['plot-uuid-3', 'plot-uuid-4'],
      frecuency: 'monthly',
      instances: 0,
    });
  });

  it('should map instances correctly when provided', () => {
    const mockReportWithDataValues = {
      dataValues: {
        id: 'report-1',
        name: 'Test',
        description: 'Desc',
        owner_id: 'user-1',
        scope: 'PRIVATE',
        instances: 5,
      },
    };

    const mockReportDirect = {
      id: 'report-2',
      name: 'Test',
      description: 'Desc',
      owner_id: 'user-1',
      scope: 'PRIVATE',
      instances: 10,
    };

    expect(toReportResponse(mockReportWithDataValues).instances).toBe(5);
    expect(toReportResponse(mockReportDirect).instances).toBe(10);
  });

  it('should handle report with mixed dataValues and direct properties', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PRIVATE',
      },
      owner_id: 'user-123',
      map_id: 'map-123',
      layers: [{ id: 'layer-1', configuration: { key: 'value' } }],
      plots: [{ id: 'plot-1', configuration: { key: 'value' } }],
      frecuency: 'daily',
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      owner: 'user-123',
      scope: 'PRIVATE',
      layers: [{ id: 'layer-1', configuration: { key: 'value' } }],
      plots: [{ id: 'plot-1', configuration: { key: 'value' } }],
      frecuency: 'daily',
      instances: 0,
    });
  });

  it('should handle null or undefined report gracefully', () => {
    const result1 = toReportResponse(null);
    const result2 = toReportResponse(undefined);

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
      },
    };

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
        scope: 'PUBLIC',
        layers: [
          { id: 'dataValues-layer', configuration: { key: 'dataValues' } },
        ],
        plots: [
          { id: 'dataValues-plot', configuration: { key: 'dataValues' } },
        ],
        frecuency: 'dataValues-frecuency',
      },
      id: 'direct-id',
      name: 'direct-name',
      description: 'direct-description',
      owner_id: 'direct-owner',
      map_id: 'direct-map',
      scope: 'PRIVATE',
      layers: [{ id: 'direct-layer', configuration: { key: 'direct' } }],
      plots: [{ id: 'direct-plot', configuration: { key: 'direct' } }],
      frecuency: 'direct-frecuency',
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'dataValues-id',
      name: 'dataValues-name',
      description: 'dataValues-description',
      owner: 'dataValues-owner',
      scope: 'PUBLIC',
      layers: [
        { id: 'dataValues-layer', configuration: { key: 'dataValues' } },
      ],
      plots: [{ id: 'dataValues-plot', configuration: { key: 'dataValues' } }],
      frecuency: 'dataValues-frecuency',
      instances: 0,
    });
  });

  it('should handle report with only some properties defined', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        owner_id: 'user-123',
        scope: 'RESTRICTED',
        frecuency: 'weekly',
      },
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: undefined,
      owner: 'user-123',
      scope: 'RESTRICTED',
      layers: [],
      plots: [],
      frecuency: 'weekly',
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
        scope: 'PUBLIC',
        layers: undefined,
        plots: undefined,
        frecuency: 'weekly',
      },
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: undefined,
      description: 'Test Description',
      owner: 'user-123',
      scope: 'PUBLIC',
      layers: [],
      plots: [],
      frecuency: 'weekly',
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
    });
  });

  it('should use default empty arrays for layers and plots when not provided', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        scope: 'PUBLIC',
        frecuency: 'weekly',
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
        scope: 'PRIVATE',
        layers: [],
        plots: [],
        frecuency: 'weekly',
      },
    };

    const result = toReportResponse(mockReport);

    expect(result.scope).toBe('PRIVATE');
  });

  it('should handle RESTRICTED scope correctly', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        scope: 'RESTRICTED',
        layers: [],
        plots: [],
        frecuency: 'weekly',
      },
    };

    const result = toReportResponse(mockReport);

    expect(result.scope).toBe('RESTRICTED');
  });

  it('should handle PUBLIC scope correctly', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        scope: 'PUBLIC',
        layers: [],
        plots: [],
        frecuency: 'weekly',
      },
    };

    const result = toReportResponse(mockReport);

    expect(result.scope).toBe('PUBLIC');
  });

  it('should handle complex layers and plots configurations', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        scope: 'PUBLIC',
        layers: [
          { id: 'layer-1', configuration: { key1: 'value1', key2: 'value2' } },
          { id: 'layer-2', configuration: { enabled: true, opacity: 0.8 } },
        ],
        plots: [
          { id: 'plot-1', configuration: { type: 'bar', color: 'blue' } },
          { id: 'plot-2', configuration: { type: 'line', dashed: true } },
        ],
        frecuency: 'monthly',
      },
    };

    const result = toReportResponse(mockReport);

    expect(result.layers).toHaveLength(2);
    expect(result.plots).toHaveLength(2);
    expect(result.layers[0]).toEqual({
      id: 'layer-1',
      configuration: { key1: 'value1', key2: 'value2' },
    });
    expect(result.plots[1]).toEqual({
      id: 'plot-2',
      configuration: { type: 'line', dashed: true },
    });
  });

  it('should fall back to report.layers when dataValues.layers is null', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        scope: 'PUBLIC',
        layers: null,
        plots: null,
        frecuency: 'weekly',
      },
      layers: [{ id: 'fallback-layer', configuration: { type: 'fallback' } }],
      plots: [{ id: 'fallback-plot', configuration: { type: 'fallback' } }],
    };

    const result = toReportResponse(mockReport);

    expect(result.layers).toEqual([
      { id: 'fallback-layer', configuration: { type: 'fallback' } },
    ]);
    expect(result.plots).toEqual([
      { id: 'fallback-plot', configuration: { type: 'fallback' } },
    ]);
  });

  it('should fall back to empty arrays when both dataValues and direct layers/plots are null', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        scope: 'PUBLIC',
        layers: null,
        plots: null,
        frecuency: 'weekly',
      },
      layers: null,
      plots: null,
    };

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
      scope: 'PUBLIC',
      layers: null,
      plots: null,
      frecuency: 'weekly',
    };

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
        scope: 'PUBLIC',
        layers: [{ id: 'layer-1', configuration: { key: 'value' } }],
        plots: [{ id: 'plot-1', configuration: { key: 'value' } }],
        frecuency: 'weekly',
        map: mockMap,
      },
    };

    const result = toReportWithMapResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      owner: 'user-123',
      scope: 'PUBLIC',
      layers: [{ id: 'layer-1', configuration: { key: 'value' } }],
      plots: [{ id: 'plot-1', configuration: { key: 'value' } }],
      frecuency: 'weekly',
      map: mockMap,
      instances: 0,
    });
  });

  it('should map report without map data correctly', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        map_id: 'map-123',
        scope: 'PUBLIC',
        layers: [{ id: 'layer-1', configuration: { key: 'value' } }],
        plots: [{ id: 'plot-1', configuration: { key: 'value' } }],
        frecuency: 'weekly',
      },
    };

    const result = toReportWithMapResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      owner: 'user-123',
      scope: 'PUBLIC',
      layers: [{ id: 'layer-1', configuration: { key: 'value' } }],
      plots: [{ id: 'plot-1', configuration: { key: 'value' } }],
      frecuency: 'weekly',
      map: undefined,
      instances: 0,
    });
  });

  it('should handle null or undefined report gracefully', () => {
    const result1 = toReportWithMapResponse(null);
    const result2 = toReportWithMapResponse(undefined);

    expect(result1).toEqual({
      id: undefined,
      name: undefined,
      description: undefined,
      owner: undefined,
      scope: undefined,
      layers: [],
      plots: [],
      frecuency: undefined,
      map: undefined,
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
      map: undefined,
      instances: 0,
    });
  });
});
