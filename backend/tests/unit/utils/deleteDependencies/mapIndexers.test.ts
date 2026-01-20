// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { Map as MapModel } from '../../../../src/models/map.model';
import {
  DeleteActions,
  IDataLayer,
  MapWithActions,
} from '../../../../src/types/deleteDependencies.types';
import {
  indexMapsByStyleUrl,
  mergeAdditionalMaps,
} from '../../../../src/utils/deleteDependencies/mapIndexers';

describe('mapIndexers', () => {
  describe('indexMapsByStyleUrl', () => {
    const createMockMap = (
      id: string,
      styleUrl: string,
      action: DeleteActions = DeleteActions.REMOVE
    ): MapModel =>
      ({
        toJSON: () => ({
          id,
          name: `Map ${id}`,
          style_url: styleUrl,
          created_at: new Date(),
          updated_at: new Date(),
          actions: action,
        }),
      }) as MapModel;

    it('should return an empty map when given an empty array', () => {
      const maps: MapModel[] = [];
      const result = indexMapsByStyleUrl(maps);

      expect(result).toBeInstanceOf(Map);
      expect(result.size).toBe(0);
    });

    it('should group maps by their style_url', () => {
      const mockMap1 = createMockMap(
        '1',
        'http://example.com/style1.json',
        DeleteActions.REMOVE
      );
      const mockMap2 = createMockMap(
        '2',
        'http://example.com/style1.json',
        DeleteActions.DISASSOCIATE
      );
      const mockMap3 = createMockMap(
        '3',
        'http://example.com/style2.json',
        DeleteActions.REMOVE
      );

      const maps = [mockMap1, mockMap2, mockMap3];
      const result = indexMapsByStyleUrl(maps);

      expect(result.size).toBe(2);
      expect(result.get('http://example.com/style1.json')).toHaveLength(2);
      expect(result.get('http://example.com/style2.json')).toHaveLength(1);
    });

    it('should correctly map each map to its style_url group', () => {
      const mockMap1 = createMockMap('1', 'http://example.com/style1.json');
      const mockMap2 = createMockMap('2', 'http://example.com/style1.json');

      const maps = [mockMap1, mockMap2];
      const result = indexMapsByStyleUrl(maps);

      const group = result.get('http://example.com/style1.json')!;
      expect(group[0].id).toBe('1');
      expect(group[1].id).toBe('2');
    });

    it('should handle maps with identical style_url', () => {
      const mockMaps = Array.from({ length: 5 }, (_, i) =>
        createMockMap(
          `${i}`,
          'http://example.com/same-style.json',
          DeleteActions.REMOVE
        )
      );

      const result = indexMapsByStyleUrl(mockMaps);

      expect(result.size).toBe(1);
      expect(result.get('http://example.com/same-style.json')).toHaveLength(5);
    });
  });

  describe('mergeAdditionalMaps', () => {
    let dataLayer: IDataLayer;

    beforeEach(() => {
      dataLayer = {
        id: 'layer1',
        name: 'Data Layer 1',
        datasource_id: 'datasource1',
        type: 'vector',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [],
      };
    });

    it('should not modify dataLayers when undefined', () => {
      const mapsByStyleUrl = new Map<string, MapWithActions[]>();
      mapsByStyleUrl.set('layer1', [
        {
          id: '1',
          name: 'Map 1',
          style_url: 'http://example.com/style.json',
          created_at: new Date(),
          updated_at: new Date(),
          actions: DeleteActions.REMOVE,
        },
      ]);

      expect(() => {
        mergeAdditionalMaps(undefined, mapsByStyleUrl);
      }).not.toThrow();
    });

    it('should not add maps when mapsByStyleUrl does not contain the dataLayer id', () => {
      const mapsByStyleUrl = new Map<string, MapWithActions[]>();
      const initialMapsLength = dataLayer.Maps!.length;

      mergeAdditionalMaps([dataLayer], mapsByStyleUrl);

      expect(dataLayer.Maps).toHaveLength(initialMapsLength);
    });

    it('should add new maps to dataLayer when mapsByStyleUrl contains the id', () => {
      const newMaps: MapWithActions[] = [
        {
          id: '1',
          name: 'Map 1',
          style_url: 'http://example.com/style1.json',
          created_at: new Date(),
          updated_at: new Date(),
          actions: DeleteActions.REMOVE,
        },
        {
          id: '2',
          name: 'Map 2',
          style_url: 'http://example.com/style1.json',
          created_at: new Date(),
          updated_at: new Date(),
          actions: DeleteActions.DISASSOCIATE,
        },
      ];

      const mapsByStyleUrl = new Map<string, MapWithActions[]>();
      mapsByStyleUrl.set('layer1', newMaps);

      mergeAdditionalMaps([dataLayer], mapsByStyleUrl);

      expect(dataLayer.Maps).toHaveLength(2);
      expect(dataLayer.Maps![0].id).toBe('1');
      expect(dataLayer.Maps![1].id).toBe('2');
    });

    it('should not add duplicate maps by id', () => {
      const existingMap: MapWithActions = {
        id: '1',
        name: 'Map 1',
        style_url: 'http://example.com/style1.json',
        created_at: new Date(),
        updated_at: new Date(),
        actions: DeleteActions.REMOVE,
      };

      dataLayer.Maps = [existingMap];

      const newMaps: MapWithActions[] = [
        {
          id: '1',
          name: 'Map 1 Updated',
          style_url: 'http://example.com/style1.json',
          created_at: new Date(),
          updated_at: new Date(),
          actions: DeleteActions.DISASSOCIATE,
        },
        {
          id: '2',
          name: 'Map 2',
          style_url: 'http://example.com/style1.json',
          created_at: new Date(),
          updated_at: new Date(),
          actions: DeleteActions.REMOVE,
        },
      ];

      const mapsByStyleUrl = new Map<string, MapWithActions[]>();
      mapsByStyleUrl.set('layer1', newMaps);

      mergeAdditionalMaps([dataLayer], mapsByStyleUrl);

      expect(dataLayer.Maps).toHaveLength(2);
      const map1 = dataLayer.Maps.find((m) => m.id === '1');
      const map2 = dataLayer.Maps.find((m) => m.id === '2');
      expect(map1).toBe(existingMap);
      expect(map2).toBeDefined();
    });

    it('should initialize Maps array if it does not exist', () => {
      const newMap: MapWithActions = {
        id: '1',
        name: 'Map 1',
        style_url: 'http://example.com/style1.json',
        created_at: new Date(),
        updated_at: new Date(),
        actions: DeleteActions.REMOVE,
      };

      dataLayer.Maps = undefined;

      const mapsByStyleUrl = new Map<string, MapWithActions[]>();
      mapsByStyleUrl.set('layer1', [newMap]);

      mergeAdditionalMaps([dataLayer], mapsByStyleUrl);

      expect(dataLayer.Maps).toBeDefined();
      expect(dataLayer.Maps).toHaveLength(1);
      expect(dataLayer.Maps![0].id).toBe('1');
    });

    it('should handle multiple dataLayers', () => {
      const dataLayer2: IDataLayer = {
        id: 'layer2',
        name: 'Data Layer 2',
        datasource_id: 'datasource2',
        type: 'vector',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [],
      };

      const map1: MapWithActions = {
        id: '1',
        name: 'Map 1',
        style_url: 'http://example.com/style1.json',
        created_at: new Date(),
        updated_at: new Date(),
        actions: DeleteActions.REMOVE,
      };

      const map2: MapWithActions = {
        id: '2',
        name: 'Map 2',
        style_url: 'http://example.com/style2.json',
        created_at: new Date(),
        updated_at: new Date(),
        actions: DeleteActions.DISASSOCIATE,
      };

      const mapsByStyleUrl = new Map<string, MapWithActions[]>();
      mapsByStyleUrl.set('layer1', [map1]);
      mapsByStyleUrl.set('layer2', [map2]);

      mergeAdditionalMaps([dataLayer, dataLayer2], mapsByStyleUrl);

      expect(dataLayer.Maps).toHaveLength(1);
      expect(dataLayer.Maps![0].id).toBe('1');
      expect(dataLayer2.Maps).toHaveLength(1);
      expect(dataLayer2.Maps![0].id).toBe('2');
    });

    it('should skip dataLayer when additional maps array is empty', () => {
      const mapsByStyleUrl = new Map<string, MapWithActions[]>();
      mapsByStyleUrl.set('layer1', []);

      const initialMapsLength = dataLayer.Maps!.length;

      mergeAdditionalMaps([dataLayer], mapsByStyleUrl);

      expect(dataLayer.Maps).toHaveLength(initialMapsLength);
    });

    it('should handle dataLayer without existing Maps gracefully', () => {
      const dataLayerWithoutMaps: IDataLayer = {
        id: 'layer3',
        name: 'Data Layer 3',
        datasource_id: 'datasource3',
        type: 'vector',
        created_at: new Date(),
        updated_at: new Date(),
      };

      const newMap: MapWithActions = {
        id: '1',
        name: 'Map 1',
        style_url: 'http://example.com/style1.json',
        created_at: new Date(),
        updated_at: new Date(),
        actions: DeleteActions.REMOVE,
      };

      const mapsByStyleUrl = new Map<string, MapWithActions[]>();
      mapsByStyleUrl.set('layer3', [newMap]);

      mergeAdditionalMaps([dataLayerWithoutMaps], mapsByStyleUrl);

      expect(dataLayerWithoutMaps.Maps).toBeDefined();
      expect(dataLayerWithoutMaps.Maps).toHaveLength(1);
    });
  });
});
