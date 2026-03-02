// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { describe, expect, it } from 'vitest';
import { toReportResponse } from '../../../src/utils/report.mapper.js';
import { MapScope } from '../../../src/types/map.types.js';

const TEST_REPORT_FREQUENCY =
  'DTSTART:20251210T100000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20360210T225959Z';
const TEST_NEXT_RUN = new Date('2025-12-10T10:00:00Z');

const BASE_REPORT_DATA = {
  id: 'report-123',
  name: 'Test Report',
  description: 'Test Description',
  owner_id: 'user-123',
  map_id: 'map-123',
  frecuency: TEST_REPORT_FREQUENCY,
  next_run: TEST_NEXT_RUN,
};

const createMockDataValues = (overrides = {}) => ({
  ...BASE_REPORT_DATA,
  scope: MapScope.PUBLIC,
  layers: [],
  plots: [],
  ...overrides,
});

const expectedBaseResponse = (data: any, instances = 0) => {
  const { owner_id, ...rest } = data;
  return {
    ...rest,
    owner: owner_id,
    instances,
  };
};

describe('toReportResponse', () => {
  it('should map report with dataValues correctly', () => {
    const mockReport = {
      dataValues: createMockDataValues({
        layers: ['layer-key-1', 'layer-key-2'],
        plots: ['plot-uuid-1', 'plot-uuid-2'],
      }),
    };

    const result = toReportResponse(mockReport);

    expect(result).toMatchObject(
      expectedBaseResponse({
        ...BASE_REPORT_DATA,
        scope: MapScope.PUBLIC,
        layers: ['layer-key-1', 'layer-key-2'],
        plots: ['plot-uuid-1', 'plot-uuid-2'],
      })
    );
  });

  it('should map report without dataValues correctly', () => {
    const mockReport = {
      ...BASE_REPORT_DATA,
      scope: MapScope.RESTRICTED,
      layers: ['layer-key-3'],
      plots: ['plot-uuid-3', 'plot-uuid-4'],
    };

    const result = toReportResponse(mockReport);

    expect(result).toMatchObject(
      expectedBaseResponse({
        ...BASE_REPORT_DATA,
        scope: MapScope.RESTRICTED,
        layers: ['layer-key-3'],
        plots: ['plot-uuid-3', 'plot-uuid-4'],
      })
    );
  });

  it('should prioritize dataValues over direct properties', () => {
    const dataValuesData = {
      id: 'dataValues-id',
      name: 'dataValues-name',
      owner_id: 'dataValues-owner',
      scope: MapScope.PUBLIC,
      layers: ['dataValues-layer'],
    };
    const directData = {
      id: 'direct-id',
      name: 'direct-name',
      owner_id: 'direct-owner',
      scope: MapScope.PRIVATE,
      layers: ['direct-layer'],
    };

    const result = toReportResponse({
      dataValues: dataValuesData,
      ...directData,
    });

    expect(result).toMatchObject(expectedBaseResponse(dataValuesData));
  });
});

describe('toReportResponse with map data', () => {
  it('should include map name and scope when map object is present', () => {
    const mockReport = {
      dataValues: createMockDataValues({
        layers: ['layer-1'],
        plots: ['plot-1'],
      }),
      map: {
        dataValues: {
          id: 'map-123',
          name: 'Test Map',
          scope_type: MapScope.PUBLIC,
        },
      },
    } as any;

    const result = toReportResponse(mockReport, 5);

    expect(result).toMatchObject({
      ...expectedBaseResponse(
        {
          ...BASE_REPORT_DATA,
          scope: MapScope.PUBLIC,
          layers: ['layer-1'],
          plots: ['plot-1'],
        },
        5
      ),
      map: {
        name: 'Test Map',
        scope: MapScope.PUBLIC,
      },
    });
  });

  it('should include map name and scope when map object is present without dataValues', () => {
    const mockReport = {
      dataValues: createMockDataValues({
        layers: ['layer-1'],
        plots: ['plot-1'],
      }),
      map: {
        id: 'map-123',
        name: 'Direct Map',
        scope_type: MapScope.PRIVATE,
      },
    } as any;

    const result = toReportResponse(mockReport, 3);

    expect(result).toMatchObject({
      ...expectedBaseResponse(
        {
          ...BASE_REPORT_DATA,
          scope: MapScope.PUBLIC,
          layers: ['layer-1'],
          plots: ['plot-1'],
        },
        3
      ),
      map: {
        name: 'Direct Map',
        scope: MapScope.PRIVATE,
      },
    });
  });

  it('should include full map data when mapData parameter is provided', () => {
    const mockReport = {
      dataValues: createMockDataValues({
        layers: ['layer-1', 'layer-2'],
        plots: ['plot-1', 'plot-2'],
      }),
    };

    const mockMapData = {
      id: 'map-123',
      name: 'Full Map Data',
      owner: 'user-123',
      scope: MapScope.RESTRICTED,
      description: 'Test map description',
      style_url: 'https://example.com/style',
      map_image: 'ABC...',
      municipalities: [],
      layers: [
        {
          id: 'layer-1',
          layerId: 'layer-key-1',
          configuration: { key: 'layer-1-key', name: 'Layer 1' },
        },
        {
          id: 'layer-2',
          layerId: 'layer-key-2',
          configuration: { key: 'layer-2-key', name: 'Layer 2' },
        },
      ],
      plots: [
        {
          id: 'plot-1',
          configuration: { key: 'plot-1-key', name: 'Plot 1' },
        },
        {
          id: 'plot-2',
          configuration: { key: 'plot-2-key', name: 'Plot 2' },
        },
      ],
    };

    const result = toReportResponse(mockReport, 10, mockMapData);

    expect(result).toMatchObject({
      ...expectedBaseResponse(
        {
          ...BASE_REPORT_DATA,
          scope: MapScope.PUBLIC,
          layers: ['layer-1', 'layer-2'],
          plots: ['plot-1', 'plot-2'],
        },
        10
      ),
      map: {
        name: 'Full Map Data',
        scope: MapScope.RESTRICTED,
        map_image: 'ABC...',
        layers: [
          {
            layerId: 'layer-key-1',
            configuration: { key: 'layer-1-key', name: 'Layer 1' },
          },
          {
            layerId: 'layer-key-2',
            configuration: { key: 'layer-2-key', name: 'Layer 2' },
          },
        ],
        plots: [
          {
            id: 'plot-1',
            configuration: { key: 'plot-1-key', name: 'Plot 1' },
          },
          {
            id: 'plot-2',
            configuration: { key: 'plot-2-key', name: 'Plot 2' },
          },
        ],
      },
    });
  });
});
