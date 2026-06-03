// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it } from 'vitest';
import { MapScope } from '../../../src/types/map.types';
import { Roles } from '../../../src/types/roles.enum';
import {
  toMapListResponse,
  toMapResponse,
} from '../../../src/utils/maps.mapper';

const TEST_MAP_BASE = {
  id: 'map-001',
  name: 'Test Map',
  owner_id: 'owner-001',
  scope_type: MapScope.PUBLIC,
  description: 'A test map',
  style_url: 'http://example.com/style.json',
  map_image: 'http://example.com/image.png',
  Municipalities: [],
  DataLayers: [],
  Plots: [],
  styleDataLayer: { name: 'Action Test Style' },
  restricted_read: ['perm1', 'perm3'],
  restricted_write: ['perm2'],
};

const TEST_EXPECTED_RESPONSE_BASE = {
  id: TEST_MAP_BASE.id,
  name: TEST_MAP_BASE.name,
  scope: MapScope.PUBLIC,
  description: TEST_MAP_BASE.description,
  style_url: TEST_MAP_BASE.style_url,
  style_url_name: TEST_MAP_BASE.styleDataLayer.name,
  map_image: TEST_MAP_BASE.map_image,
  municipalities: TEST_MAP_BASE.Municipalities,
  layers: TEST_MAP_BASE.DataLayers,
  plots: TEST_MAP_BASE.Plots,
};

describe('maps.mapper', () => {
  describe('toMapResponse', () => {
    it('should correctly map map data with dlRows and plotRows options', () => {
      const mockMap = {
        id: 'map-001',
        name: 'Test Map',
        owner_id: 'owner-001',
        scope_type: MapScope.PUBLIC,
        description: 'A test map',
        style_url: 'http://example.com/style.json',
        map_image: 'http://example.com/image.png',
        dataValues: {
          id: 'map-001',
          name: 'Test Map',
          owner_id: 'owner-001',
          scope_type: MapScope.PUBLIC,
          description: 'A test map',
          style_url: 'http://example.com/style.json',
          map_image: 'http://example.com/image.png',
          Municipalities: [
            {
              dataValues: {
                id: 'muni-001',
                name: 'Test Municipality 1',
                minLatitude: 10,
                minLongitude: 20,
                maxLatitude: 30,
                maxLongitude: 40,
              },
            },
          ],
          styleDataLayer: { name: 'Test Style Layer' },
        },
      };

      const mockDlRows = [
        {
          DataLayers: {
            id: 'dl-001',
            map_datalayer: { configuration: { key: 'value1' } },
          },
        },
      ];

      const mockPlotRows = [
        {
          Plots: {
            id: 'plot-001',
            map_plot: { configuration: { key: 'value2' } },
          },
        },
      ];

      const result = toMapResponse(mockMap, {
        dlRows: mockDlRows,
        plotRows: mockPlotRows,
      });

      expect(result).toEqual({
        id: 'map-001',
        name: 'Test Map',
        owner: 'owner-001',
        scope: MapScope.PUBLIC,
        description: 'A test map',
        style_url: 'http://example.com/style.json',
        style_url_name: 'Test Style Layer',
        map_image: 'http://example.com/image.png',
        municipalities: [
          {
            id: 'muni-001',
            name: 'Test Municipality 1',
            geographicalBoundary: {
              minLatitude: 10,
              minLongitude: 20,
              maxLatitude: 30,
              maxLongitude: 40,
            },
          },
        ],
        layers: [{ id: 'dl-001', configuration: { key: 'value1' } }],
        plots: [{ id: 'plot-001', configuration: { key: 'value2' } }],
        actions: {
          readOnly: false,
          reports: true,
        },
      });
    });

    it('should correctly map map data without dlRows and plotRows options, using map.dataValues', () => {
      const mockMap = {
        dataValues: {
          id: 'map-002',
          name: 'Another Map',
          owner_id: 'owner-002',
          scope_type: MapScope.PRIVATE,
          description: 'Another test map',
          style_url: 'http://example.com/style2.json',
          map_image: 'http://example.com/image2.png',
          DataLayers: [
            {
              id: 'dl-002',
              map_datalayer: {
                dataValues: { configuration: { key: 'value3' } },
              },
            },
            {
              id: 'dl-003',
              map_datalayer: { configuration: { key: 'value4' } },
            },
            {
              id: 'dl-004',
              configuration: { key: 'value5' },
            },
            {
              id: 'dl-005',
            },
          ],
          Plots: [
            {
              id: 'plot-002',
              map_plot: { dataValues: { configuration: { key: 'value6' } } },
            },
            {
              id: 'plot-003',
              map_plot: { configuration: { key: 'value7' } },
            },
            {
              id: 'plot-004',
              configuration: { key: 'value8' },
            },
            {
              id: 'plot-005',
            },
          ],
          Municipalities: [
            {
              dataValues: {
                id: 'muni-002',
                name: 'Test Municipality 2',
                minLatitude: 11,
                minLongitude: 21,
                maxLatitude: 31,
                maxLongitude: 41,
              },
            },
          ],
          styleDataLayer: { name: 'Another Style Layer' },
        },
      };

      const result = toMapResponse(mockMap);

      expect(result).toEqual({
        id: 'map-002',
        name: 'Another Map',
        owner: 'owner-002',
        scope: MapScope.PRIVATE,
        description: 'Another test map',
        style_url: 'http://example.com/style2.json',
        style_url_name: 'Another Style Layer',
        map_image: 'http://example.com/image2.png',
        municipalities: [
          {
            id: 'muni-002',
            name: 'Test Municipality 2',
            geographicalBoundary: {
              minLatitude: 11,
              minLongitude: 21,
              maxLatitude: 31,
              maxLongitude: 41,
            },
          },
        ],
        layers: [
          { id: 'dl-002', layerId: undefined, configuration: {} },
          { id: 'dl-003', layerId: undefined, configuration: { key: 'value4' } },
          { id: 'dl-004', layerId: undefined, configuration: { key: 'value5' } },
          { id: 'dl-005', layerId: undefined, configuration: {} },
        ],
        plots: [
          { id: 'plot-002', configuration: {} },
          { id: 'plot-003', configuration: { key: 'value7' } },
          { id: 'plot-004', configuration: {} },
          { id: 'plot-005', configuration: {} },
        ],
        actions: {
          readOnly: false,
          reports: true,
        },
      });
    });

    it('should handle null or undefined map properties gracefully', () => {
      const mockMap = {
        id: 'map-003',
        name: 'Map with nulls',
        dataValues: {
          id: 'map-003',
          name: 'Map with nulls',
          Municipalities: null,
          DataLayers: null,
          Plots: null,
        },
      };

      const result = toMapResponse(mockMap);

      expect(result).toEqual({
        id: 'map-003',
        name: 'Map with nulls',
        owner: undefined,
        scope: undefined,
        description: undefined,
        style_url: undefined,
        style_url_name: undefined,
        map_image: undefined,
        municipalities: undefined,
        layers: [],
        plots: [],
        actions: {
          readOnly: false,
          reports: true,
        },
      });
    });

    it('should handle empty arrays for DataLayers, Plots, and Municipalities', () => {
      const mockMap = {
        dataValues: {
          id: 'map-004',
          name: 'Map with empty arrays',
          owner_id: 'owner-004',
          scope_type: MapScope.PUBLIC,
          description: 'A map with empty arrays',
          style_url: 'http://example.com/style4.json',
          map_image: 'http://example.com/image4.png',
          Municipalities: [],
          DataLayers: [],
          Plots: [],
          styleDataLayer: { name: 'Empty Arrays Style' },
        },
      };

      const result = toMapResponse(mockMap);

      expect(result).toEqual({
        id: 'map-004',
        name: 'Map with empty arrays',
        owner: 'owner-004',
        scope: MapScope.PUBLIC,
        description: 'A map with empty arrays',
        style_url: 'http://example.com/style4.json',
        style_url_name: 'Empty Arrays Style',
        map_image: 'http://example.com/image4.png',
        municipalities: [],
        layers: [],
        plots: [],
        actions: {
          readOnly: false,
          reports: true,
        },
      });
    });

    it('should include layerId from map_datalayer.id in dlRows path', () => {
      const mockMap = {
        dataValues: {
          id: 'map-006',
          name: 'Map With LayerId',
          owner_id: 'owner-006',
          scope_type: MapScope.PUBLIC,
          description: 'Map to test layerId in dlRows',
          style_url: 'http://example.com/style6.json',
          map_image: 'http://example.com/image6.png',
          Municipalities: [],
          styleDataLayer: { name: 'LayerId Style' },
        },
      };

      const mockDlRows = [
        {
          DataLayers: {
            id: 'dl-010',
            map_datalayer: { id: 'mdl-010', configuration: { key: 'valA' } },
          },
        },
        {
          DataLayers: {
            id: 'dl-011',
            map_datalayer: { configuration: { key: 'valB' } }, // no id → layerId undefined
          },
        },
      ];

      const result = toMapResponse(mockMap, { dlRows: mockDlRows, plotRows: [] });

      expect(result.layers).toEqual([
        { id: 'dl-010', layerId: 'mdl-010', configuration: { key: 'valA' } },
        { id: 'dl-011', layerId: undefined, configuration: { key: 'valB' } },
      ]);
    });

    it('should include layerId from dataValues.map_datalayer.id in non-dlRows path', () => {
      const mockMap = {
        dataValues: {
          id: 'map-007',
          name: 'Map With LayerId DataValues',
          owner_id: 'owner-007',
          scope_type: MapScope.PUBLIC,
          description: 'Map to test layerId in dataValues path',
          style_url: 'http://example.com/style7.json',
          map_image: 'http://example.com/image7.png',
          DataLayers: [
            {
              dataValues: {
                id: 'dl-012',
                map_datalayer: { id: 'mdl-012', configuration: { key: 'valC' } },
              },
            },
            {
              dataValues: {
                id: 'dl-013',
                map_datalayer: { configuration: { key: 'valD' } }, // no id → layerId undefined
              },
            },
          ],
          Plots: [],
          Municipalities: [],
          styleDataLayer: { name: 'LayerId DataValues Style' },
        },
      };

      const result = toMapResponse(mockMap);

      expect(result.layers).toEqual([
        { id: 'dl-012', layerId: 'mdl-012', configuration: { key: 'valC' } },
        { id: 'dl-013', layerId: undefined, configuration: { key: 'valD' } },
      ]);
    });

    it('should merge hasBatch from plot configuration in plotRows path', () => {
      const mockMap = {
        dataValues: {
          id: 'map-008',
          name: 'Map With HasBatch PlotRows',
          owner_id: 'owner-008',
          scope_type: MapScope.PUBLIC,
          description: 'Map to test hasBatch in plotRows',
          style_url: 'http://example.com/style8.json',
          map_image: 'http://example.com/image8.png',
          Municipalities: [],
          styleDataLayer: { name: 'HasBatch Style' },
        },
      };

      const mockPlotRows = [
        {
          Plots: {
            id: 'plot-010',
            map_plot: { configuration: { visualKey: 'val1' } },
            configuration: { hasBatch: 'true' },
          },
        },
        {
          Plots: {
            id: 'plot-011',
            map_plot: { configuration: { visualKey: 'val2' } },
            // no hasBatch → not merged
          },
        },
      ];

      const result = toMapResponse(mockMap, { dlRows: [], plotRows: mockPlotRows });

      expect(result.plots).toEqual([
        { id: 'plot-010', configuration: { visualKey: 'val1', hasBatch: 'true' } },
        { id: 'plot-011', configuration: { visualKey: 'val2' } },
      ]);
    });

    it('should merge hasBatch from dataValues.configuration in non-dlRows path', () => {
      const mockMap = {
        dataValues: {
          id: 'map-009',
          name: 'Map With HasBatch DataValues',
          owner_id: 'owner-009',
          scope_type: MapScope.PUBLIC,
          description: 'Map to test hasBatch in dataValues path',
          style_url: 'http://example.com/style9.json',
          map_image: 'http://example.com/image9.png',
          DataLayers: [],
          Plots: [
            {
              dataValues: {
                id: 'plot-012',
                map_plot: { configuration: { visualKey: 'val3' } },
                configuration: { hasBatch: 'true' },
              },
            },
            {
              dataValues: {
                id: 'plot-013',
                map_plot: { configuration: { visualKey: 'val4' } },
                // no hasBatch → not merged
              },
            },
          ],
          Municipalities: [],
          styleDataLayer: { name: 'HasBatch DataValues Style' },
        },
      };

      const result = toMapResponse(mockMap);

      expect(result.plots).toEqual([
        { id: 'plot-012', configuration: { visualKey: 'val3', hasBatch: 'true' } },
        { id: 'plot-013', configuration: { visualKey: 'val4' } },
      ]);
    });

    it('should handle map properties directly on the map object (not in dataValues)', () => {
      const mockMap = {
        id: 'map-005',
        name: 'Direct Map',
        owner_id: 'owner-005',
        scope_type: MapScope.PUBLIC,
        description: 'A direct map',
        style_url: 'http://example.com/style5.json',
        map_image: 'http://example.com/image5.png',
        Municipalities: [
          {
            id: 'muni-005',
            name: 'Direct Municipality',
            minLatitude: 15,
            minLongitude: 25,
            maxLatitude: 35,
            maxLongitude: 45,
          },
        ],
        DataLayers: [
          {
            id: 'dl-006',
            map_datalayer: { configuration: { key: 'value9' } },
          },
        ],
        Plots: [
          {
            id: 'plot-006',
            map_plot: { configuration: { key: 'value10' } },
          },
        ],
        styleDataLayer: { name: 'Direct Style' },
      };

      const result = toMapResponse(mockMap);

      expect(result).toEqual({
        id: 'map-005',
        name: 'Direct Map',
        owner: 'owner-005',
        scope: MapScope.PUBLIC,
        description: 'A direct map',
        style_url: 'http://example.com/style5.json',
        style_url_name: 'Direct Style',
        map_image: 'http://example.com/image5.png',
        municipalities: undefined,
        layers: [],
        plots: [],
        actions: {
          readOnly: false,
          reports: true,
        },
      });
    });
  });

  describe('toMapListResponse', () => {
    const USER_PERMISSIONS = [
      `resource_access.tool1.roles.${Roles.USER}`,
      'groups.TestGroup',
    ];

    const TEST_CASES_BY_USER_TYPE = [
      {
        case: 'anonymous user',
        user: {
          userId: null,
          roles: [],
          permissions: [],
        },
        map: { scope: MapScope.PUBLIC },
        expected: true,
      },
      {
        case: 'USER role',
        user: {
          userId: 'user',
          roles: [Roles.USER],
          permissions: USER_PERMISSIONS,
        },
        map: { scope: MapScope.PUBLIC },
        expected: true,
      },
      {
        case: 'TECHNICIAN non owner nor permission',
        user: {
          userId: 'technician',
          roles: [Roles.TECHNICIAN],
          permissions: [
            ...USER_PERMISSIONS,
            `resource_access.tool1.roles.${Roles.TECHNICIAN}`,
          ],
        },
        map: { scope: MapScope.PUBLIC },
        expected: true,
      },
      {
        case: 'TECHNICIAN non owner nor permission',
        user: {
          userId: 'technician',
          roles: [Roles.TECHNICIAN],
          permissions: [
            ...USER_PERMISSIONS,
            `resource_access.tool1.roles.${Roles.TECHNICIAN}`,
          ],
        },
        map: { scope: MapScope.RESTRICTED },
        expected: true,
      },      
      {
        case: 'TECHNICIAN non owner nor permission',
        user: {
          userId: 'technician',
          roles: [Roles.TECHNICIAN],
          permissions: [
            ...USER_PERMISSIONS,
            `resource_access.tool1.roles.${Roles.TECHNICIAN}`,
          ],
        },
        map: { scope: MapScope.PRIVATE },
        expected: true,
      },      
      {
        case: 'TECHNICIAN read permission',
        user: {
          userId: 'technician',
          roles: [Roles.TECHNICIAN],
          permissions: [
            ...USER_PERMISSIONS,
            `resource_access.tool1.roles.${Roles.TECHNICIAN}`,
            TEST_MAP_BASE.restricted_read[1],
          ],
        },
        map: { scope: MapScope.RESTRICTED },
        expected: true,
      },      
      {
        case: 'TECHNICIAN write permission',
        user: {
          userId: 'technician',
          roles: [Roles.TECHNICIAN],
          permissions: [
            ...USER_PERMISSIONS,
            `resource_access.tool1.roles.${Roles.TECHNICIAN}`,
            TEST_MAP_BASE.restricted_write[0],
          ],
        },
        map: { scope: MapScope.RESTRICTED },
        expected: false,
      },      
      {
        case: 'TECHNICIAN owner',
        user: {
          userId: TEST_MAP_BASE.owner_id,
          roles: [Roles.TECHNICIAN],
          permissions: [
            ...USER_PERMISSIONS,
            `resource_access.tool1.roles.${Roles.TECHNICIAN}`,
          ],
        },
        map: { scope: MapScope.PUBLIC },
        expected: false,
      },      
      {
        case: 'ADMIN role',
        user: {
          userId: 'admin',
          roles: [Roles.ADMIN],
          permissions: [
            ...USER_PERMISSIONS,
            `resource_access.tool1.roles.${Roles.ADMIN}`,
          ],
        },
        map: { scope: MapScope.PUBLIC },
        expected: false,
      },
      {
        case: 'ADMIN role',
        user: {
          userId: 'admin',
          roles: [Roles.ADMIN],
          permissions: [
            ...USER_PERMISSIONS,
            `resource_access.tool1.roles.${Roles.ADMIN}`,
          ],
        },
        map: { scope: MapScope.RESTRICTED },
        expected: false,
      },      
      {
        case: 'ADMIN role',
        user: {
          userId: 'admin',
          roles: [Roles.ADMIN],
          permissions: [
            ...USER_PERMISSIONS,
            `resource_access.tool1.roles.${Roles.ADMIN}`,
          ],
        },
        map: { scope: MapScope.PRIVATE },
        expected: false,
      },      
    ];

    TEST_CASES_BY_USER_TYPE.forEach(({ case: testCase, user, map, expected }) => {
      it(`should set readOnly to ${expected} for ${testCase} on ${map.scope} maps`, () => {
        const mockMap = { dataValues: { ...TEST_MAP_BASE, scope_type: map.scope } };
        const result = toMapListResponse(mockMap, user.userId, user.roles, user.permissions, true);

        expect(result).toEqual({
          ...TEST_EXPECTED_RESPONSE_BASE,
          scope: map.scope,
          actions: {
            readOnly: expected,
            reports: true,
          },
        });
      });
    });
  });
});
