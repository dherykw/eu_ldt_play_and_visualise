// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it } from 'vitest';
import { toMapResponse, toMapResponseWithActions } from '../../../src/utils/maps.mapper';
import { MapScope } from '../../../src/types/map.types';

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
          { id: 'dl-002', configuration: {} },
          { id: 'dl-003', configuration: { key: 'value4' } },
          { id: 'dl-004', configuration: { key: 'value5' } },
          { id: 'dl-005', configuration: {} },
        ],
        plots: [
          { id: 'plot-002', configuration: {} },
          { id: 'plot-003', configuration: { key: 'value7' } },
          { id: 'plot-004', configuration: { key: 'value8' } },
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

  describe('toMapResponseWithActions', () => {
    it('should set readOnly to true for anonymous user without write access', () => {
      const mockMap = {
        dataValues: {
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
        },
      };

      const result = toMapResponseWithActions(mockMap, null, [], [], true);

      expect(result).toEqual({
        id: 'map-001',
        name: 'Test Map',
        scope: MapScope.PUBLIC,
        description: 'A test map',
        style_url: 'http://example.com/style.json',
        style_url_name: 'Action Test Style',
        map_image: 'http://example.com/image.png',
        municipalities: [],
        layers: [],
        plots: [],
        actions: {
          readOnly: true,
          reports: true,
        },
      });
    });
  });
});
