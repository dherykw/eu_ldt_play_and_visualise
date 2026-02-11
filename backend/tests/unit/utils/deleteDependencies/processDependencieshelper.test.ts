// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { describe, expect, it } from 'vitest';
import {
  DeleteActions,
  IDataLayer,
  IDatasource,
  IMap,
  IMunicipality,
  IPlot,
} from '../../../../src/types/deleteDependencies.types';
import {
  determineMapActions,
  processDataLayerDependencies,
  processDataSourceDependencies,
  processMapDependencies,
  processMapDependenciesInDataLayerContext,
  processMapLayerDependencies,
  processMapPlotDependencies,
  processMunicipalityDependencies,
  processPlotDependencies,
} from '../../../../src/utils/deleteDependencies/processDependencieshelper';

describe('processDependencieshelper', () => {
  describe('processDataSourceDependencies', () => {
    it('should process a datasource with no datalayers', () => {
      const datasource: IDatasource = {
        id: 'ds1',
        name: 'DataSource 1',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
      };

      const result = processDataSourceDependencies(datasource);

      expect(result.DataSource).toBeDefined();
      expect(result.DataSource.id).toBe('ds1');
      expect(result.DataSource.name).toBe('DataSource 1');
      expect(result.DataSource.actions).toBe(DeleteActions.REMOVE);
      expect(result.DataSource.DataLayers).toEqual([]);
    });

    it('should process a datasource with datalayers', () => {
      const datasource: IDatasource = {
        id: 'ds1',
        name: 'DataSource 1',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        DataLayers: [
          {
            id: 'dl1',
            name: 'DataLayer 1',
            datasource_id: 'ds1',
            type: 'vector',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            Maps: [],
          },
        ],
      };

      const result = processDataSourceDependencies(datasource);

      expect(result.DataSource.DataLayers).toBeDefined();
      expect(result.DataSource.DataLayers).toHaveLength(1);
      expect(result.DataSource.DataLayers![0].id).toBe('dl1');
      expect((result.DataSource.DataLayers![0] as any).actions).toBe(
        DeleteActions.REMOVE
      );
    });

    it('should preserve datasource metadata', () => {
      const createdDate = new Date('2025-01-01');
      const updatedDate = new Date('2025-01-02');
      const datasource: IDatasource = {
        id: 'ds-test',
        name: 'Test DataSource',
        created_at: createdDate,
        updated_at: updatedDate,
      };

      const result = processDataSourceDependencies(datasource);

      expect(result.DataSource.id).toBe('ds-test');
      expect(result.DataSource.name).toBe('Test DataSource');
      expect(result.DataSource.created_at).toBe(createdDate);
      expect(result.DataSource.updated_at).toBe(updatedDate);
    });

    it('should handle multiple datalayers', () => {
      const datasource: IDatasource = {
        id: 'ds1',
        name: 'DataSource 1',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        DataLayers: [
          {
            id: 'dl1',
            name: 'DataLayer 1',
            datasource_id: 'ds1',
            type: 'vector',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            Maps: [],
          },
          {
            id: 'dl2',
            name: 'DataLayer 2',
            datasource_id: 'ds1',
            type: 'raster',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            Maps: [],
          },
        ],
      };

      const result = processDataSourceDependencies(datasource);

      expect(result.DataSource.DataLayers).toBeDefined();
      expect(result.DataSource.DataLayers).toHaveLength(2);
      expect(result.DataSource.DataLayers![0].id).toBe('dl1');
      expect(result.DataSource.DataLayers![1].id).toBe('dl2');
    });
  });

  describe('processDataLayerDependencies', () => {
    it('should process a datalayer with no maps or plots', () => {
      const dataLayer: IDataLayer = {
        id: 'dl1',
        name: 'DataLayer 1',
        datasource_id: 'ds1',
        type: 'vector',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
      };

      const result = processDataLayerDependencies(dataLayer);

      expect(result.id).toBe('dl1');
      expect(result.name).toBe('DataLayer 1');
      expect(result.datasource_id).toBe('ds1');
      expect(result.type).toBe('vector');
      expect(result.actions).toBe(DeleteActions.REMOVE);
      expect(result.Maps).toEqual([]);
      expect(result.Plots).toBeUndefined();
    });

    it('should process a datalayer with plots', () => {
      const dataLayer: IDataLayer = {
        id: 'dl1',
        name: 'DataLayer 1',
        datasource_id: 'ds1',
        type: 'vector',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Plots: [
          {
            id: 'plot1',
            name: 'Plot 1',
            plot_type: 'line',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
          },
        ],
      };

      const result = processDataLayerDependencies(dataLayer);

      expect(result.Plots).toBeDefined();
      expect(result.Plots).toHaveLength(1);
      expect(result.Plots![0].id).toBe('plot1');
      expect((result.Plots![0] as any).actions).toBe(DeleteActions.REMOVE);
    });

    it('should process a datalayer with maps', () => {
      const dataLayer: IDataLayer = {
        id: 'dl1',
        name: 'DataLayer 1',
        datasource_id: 'ds1',
        type: 'vector',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [
          {
            id: 'map1',
            name: 'Map 1',
            style_url: 'dl1',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.REMOVE,
          },
        ],
      };

      const result = processDataLayerDependencies(dataLayer);

      expect(result.Maps).toBeDefined();
      expect(result.Maps).toHaveLength(1);
      expect(result.Maps![0].id).toBe('map1');
    });

    it('should preserve datalayer metadata', () => {
      const createdDate = new Date('2025-01-01');
      const updatedDate = new Date('2025-01-02');
      const dataLayer: IDataLayer = {
        id: 'dl-test',
        name: 'Test Layer',
        datasource_id: 'ds-test',
        type: 'raster',
        created_at: createdDate,
        updated_at: updatedDate,
      };

      const result = processDataLayerDependencies(dataLayer);

      expect(result.id).toBe('dl-test');
      expect(result.name).toBe('Test Layer');
      expect(result.datasource_id).toBe('ds-test');
      expect(result.type).toBe('raster');
      expect(result.created_at).toBe(createdDate);
      expect(result.updated_at).toBe(updatedDate);
    });

    it('should handle empty plots array', () => {
      const dataLayer: IDataLayer = {
        id: 'dl1',
        name: 'DataLayer 1',
        datasource_id: 'ds1',
        type: 'vector',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Plots: [],
      };

      const result = processDataLayerDependencies(dataLayer);

      expect(result.Plots).toBeUndefined();
    });
  });

  describe('processMapDependenciesInDataLayerContext', () => {
    it('should process map with style_url matching dataLayerId as REMOVE', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'dl1',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
      };

      const result = processMapDependenciesInDataLayerContext('dl1', [], map);

      expect(result.processedMaps).toHaveLength(1);
      expect(result.processedMaps[0].id).toBe('map1');
      expect(result.processedMaps[0].actions).toBe(DeleteActions.REMOVE);
    });

    it('should process map with style_url not matching dataLayerId as DISASSOCIATE', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'other-style',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
      };

      const result = processMapDependenciesInDataLayerContext('dl1', [], map);

      expect(result.processedMaps).toHaveLength(1);
      expect(result.processedMaps[0].id).toBe('map1');
      expect(result.processedMaps[0].actions).toBe(DeleteActions.DISASSOCIATE);
    });

    it('should process map with reports and action REMOVE', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'dl1',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Reports: [
          {
            id: 'report1',
            name: 'Report 1',
            layers: ['dl1-layer1'],
            plots: [],
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.REMOVE,
          },
        ],
      };

      const result = processMapDependenciesInDataLayerContext('dl1', [], map);

      expect(result.processedMaps[0].Reports).toBeDefined();
      expect((result.processedMaps[0].Reports![0] as any).actions).toBe(
        DeleteActions.REMOVE
      );
      expect(
        (result.processedMaps[0].Reports![0] as any).created_at
      ).toBeDefined();
      expect(
        (result.processedMaps[0].Reports![0] as any).updated_at
      ).toBeDefined();
    });

    it('should process map with plots and action REMOVE', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'dl1',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Plots: [
          {
            id: 'plot1',
            name: 'Plot 1',
            plot_type: 'line',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.REMOVE,
          },
        ],
      };

      const result = processMapDependenciesInDataLayerContext('dl1', [], map);

      expect(result.processedMaps[0].Plots).toBeDefined();
      expect((result.processedMaps[0].Plots![0] as any).actions).toBe(
        DeleteActions.REMOVE
      );
    });

    it('should preserve map metadata', () => {
      const createdDate = new Date('2025-01-01');
      const updatedDate = new Date('2025-01-02');
      const map: IMap = {
        id: 'map-test',
        name: 'Test Map',
        style_url: 'dl1',
        created_at: createdDate,
        updated_at: updatedDate,
      };

      const result = processMapDependenciesInDataLayerContext('dl1', [], map);

      expect(result.processedMaps[0].id).toBe('map-test');
      expect(result.processedMaps[0].name).toBe('Test Map');
      expect(result.processedMaps[0].created_at).toBe(createdDate);
      expect(result.processedMaps[0].updated_at).toBe(updatedDate);
    });

    it('should filter plots belonging to datalayer in DISASSOCIATE action', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'other-style',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Plots: [
          {
            id: 'plot1',
            name: 'Plot 1',
            plot_type: 'line',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
          },
          {
            id: 'plot2',
            name: 'Plot 2',
            plot_type: 'bar',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
      };

      const dataLayerPlots = [
        {
          id: 'plot1',
          name: 'Plot 1',
          plot_type: 'line',
          created_at: new Date('2025-01-01'),
          updated_at: new Date('2025-01-02'),
        },
      ];

      const result = processMapDependenciesInDataLayerContext(
        'dl1',
        dataLayerPlots,
        map
      );

      expect(result.processedMaps[0].Plots).toBeDefined();
      expect(result.processedMaps[0].Plots).toHaveLength(1);
      expect(result.processedMaps[0].Plots![0].id).toBe('plot1');
      expect((result.processedMaps[0].Plots![0] as any).actions).toBe(
        DeleteActions.DISASSOCIATE
      );
    });

    it('should filter reports by datalayer in layers in DISASSOCIATE action', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'other-style',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Reports: [
          {
            id: 'report1',
            name: 'Report 1',
            layers: ['dl1-layer1', 'dl1-layer2'],
            plots: [],
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
          },
          {
            id: 'report2',
            name: 'Report 2',
            layers: ['dl2-layer1'],
            plots: [],
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
        MapDatalayers: [
          {
            key: 'layer1-key',
            id: 'dl1-layer1',
            datalayer_id: 'dl1',
            configuration: {},
            actions: DeleteActions.DISASSOCIATE,
          },
          {
            key: 'layer2-key',
            id: 'dl1-layer2',
            datalayer_id: 'dl1',
            configuration: {},
            actions: DeleteActions.DISASSOCIATE,
          },
          {
            key: 'layer3-key',
            id: 'dl2-layer1',
            datalayer_id: 'dl2',
            configuration: {},
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
      };

      const result = processMapDependenciesInDataLayerContext('dl1', [], map);

      expect(result.processedMaps[0].Reports).toBeDefined();
      expect(result.processedMaps[0].Reports).toHaveLength(1);
      expect(result.processedMaps[0].Reports![0].id).toBe('report1');
      expect((result.processedMaps[0].Reports![0] as any).actions).toBe(
        DeleteActions.DISASSOCIATE
      );
      expect(
        (result.processedMaps[0].Reports![0] as any).created_at
      ).toBeDefined();
      expect(
        (result.processedMaps[0].Reports![0] as any).updated_at
      ).toBeDefined();
    });

    it('should handle map with MapDatalayers in DISASSOCIATE action', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'other-style',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        MapDatalayers: [
          {
            key: 'layer1',
            datalayer_id: 'dl1',
            configuration: {},
            actions: DeleteActions.DISASSOCIATE,
          },
          {
            key: 'layer2',
            datalayer_id: 'dl2',
            configuration: {},
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
      };

      const result = processMapDependenciesInDataLayerContext('dl1', [], map);

      expect(result.processedMaps[0].MapDatalayers).toBeDefined();
      expect(result.processedMaps[0].MapDatalayers).toHaveLength(1);
      expect(result.processedMaps[0].MapDatalayers![0].datalayer_id).toBe(
        'dl1'
      );
      expect((result.processedMaps[0].MapDatalayers![0] as any).actions).toBe(
        DeleteActions.DISASSOCIATE
      );
    });
  });

  describe('determineMapActions', () => {
    it('should return empty array when datalayer has no maps', () => {
      const dataLayer: IDataLayer = {
        id: 'dl1',
        name: 'DataLayer 1',
        datasource_id: 'ds1',
        type: 'vector',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
      };

      const result = determineMapActions(dataLayer);

      expect(result.processedMaps).toEqual([]);
    });

    it('should process maps with style_url matching dataLayerId as REMOVE', () => {
      const dataLayer: IDataLayer = {
        id: 'dl1',
        name: 'DataLayer 1',
        datasource_id: 'ds1',
        type: 'vector',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [
          {
            id: 'map1',
            name: 'Map 1',
            style_url: 'dl1',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.REMOVE,
          },
        ],
      };

      const result = determineMapActions(dataLayer);

      expect(result.processedMaps).toHaveLength(1);
      expect(result.processedMaps[0].id).toBe('map1');
      expect(result.processedMaps[0].actions).toBe(DeleteActions.REMOVE);
    });

    it('should process maps with style_url not matching dataLayerId as DISASSOCIATE', () => {
      const dataLayer: IDataLayer = {
        id: 'dl1',
        name: 'DataLayer 1',
        datasource_id: 'ds1',
        type: 'vector',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [
          {
            id: 'map1',
            name: 'Map 1',
            style_url: 'other-style',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
      };

      const result = determineMapActions(dataLayer);

      expect(result.processedMaps).toHaveLength(1);
      expect(result.processedMaps[0].id).toBe('map1');
      expect(result.processedMaps[0].actions).toBe(DeleteActions.DISASSOCIATE);
    });

    it('should process multiple maps with different actions', () => {
      const dataLayer: IDataLayer = {
        id: 'dl1',
        name: 'DataLayer 1',
        datasource_id: 'ds1',
        type: 'vector',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [
          {
            id: 'map1',
            name: 'Map 1',
            style_url: 'dl1',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.REMOVE,
          },
          {
            id: 'map2',
            name: 'Map 2',
            style_url: 'other-style',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
      };

      const result = determineMapActions(dataLayer);

      expect(result.processedMaps).toHaveLength(2);
      expect(result.processedMaps[0].actions).toBe(DeleteActions.REMOVE);
      expect(result.processedMaps[1].actions).toBe(DeleteActions.DISASSOCIATE);
    });

    it('should handle maps with plots', () => {
      const dataLayer: IDataLayer = {
        id: 'dl1',
        name: 'DataLayer 1',
        datasource_id: 'ds1',
        type: 'vector',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Plots: [
          {
            id: 'plot1',
            name: 'Plot 1',
            plot_type: 'line',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
          },
        ],
        Maps: [
          {
            id: 'map1',
            name: 'Map 1',
            style_url: 'other-style',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
      };

      const result = determineMapActions(dataLayer);

      expect(result.processedMaps).toHaveLength(1);
      expect(result.processedMaps[0].actions).toBe(DeleteActions.DISASSOCIATE);
    });

    it('should handle maps with MapDatalayers', () => {
      const dataLayer: IDataLayer = {
        id: 'dl1',
        name: 'DataLayer 1',
        datasource_id: 'ds1',
        type: 'vector',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [
          {
            id: 'map1',
            name: 'Map 1',
            style_url: 'other-style',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
            MapDatalayers: [
              {
                key: 'layer1',
                datalayer_id: 'dl1',
                configuration: {},
                actions: DeleteActions.DISASSOCIATE,
              },
            ],
          },
        ],
      };

      const result = determineMapActions(dataLayer);

      expect(result.processedMaps).toHaveLength(1);
      expect(result.processedMaps[0].MapDatalayers).toBeDefined();
    });

    it('should handle empty map array', () => {
      const dataLayer: IDataLayer = {
        id: 'dl1',
        name: 'DataLayer 1',
        datasource_id: 'ds1',
        type: 'vector',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [],
      };

      const result = determineMapActions(dataLayer);

      expect(result.processedMaps).toEqual([]);
    });
  });

  describe('integration tests', () => {
    it('should process a complete datasource hierarchy', () => {
      const datasource: IDatasource = {
        id: 'ds1',
        name: 'Complete DataSource',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        DataLayers: [
          {
            id: 'dl1',
            name: 'DataLayer 1',
            datasource_id: 'ds1',
            type: 'vector',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            Plots: [
              {
                id: 'plot1',
                name: 'Plot 1',
                plot_type: 'line',
                created_at: new Date('2025-01-01'),
                updated_at: new Date('2025-01-02'),
              },
            ],
            Maps: [
              {
                id: 'map1',
                name: 'Map 1',
                style_url: 'dl1',
                created_at: new Date('2025-01-01'),
                updated_at: new Date('2025-01-02'),
                actions: DeleteActions.REMOVE,
              },
            ],
          },
        ],
      };

      const result = processDataSourceDependencies(datasource);

      expect(result.DataSource.id).toBe('ds1');
      expect(result.DataSource.actions).toBe(DeleteActions.REMOVE);
      expect(result.DataSource.DataLayers).toBeDefined();
      expect(result.DataSource.DataLayers).toHaveLength(1);
      expect(result.DataSource.DataLayers![0].Plots).toHaveLength(1);
      expect(result.DataSource.DataLayers![0].Maps).toHaveLength(1);
    });
  });

  describe('processMapDependencies', () => {
    it('should process map with no dependencies as REMOVE', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
      };

      const result = processMapDependencies(map);

      expect(result.Map.id).toBe('map1');
      expect(result.Map.name).toBe('Map 1');
      expect(result.Map.actions).toBe(DeleteActions.REMOVE);
      expect(result.Map.Reports).toBeUndefined();
      expect(result.Map.Plots).toBeUndefined();
      expect(result.Map.Municipalities).toBeUndefined();
    });

    it('should process map with Reports as REMOVE action', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Reports: [
          {
            id: 'report1',
            name: 'Report 1',
            layers: ['layer1'],
            plots: ['plot1'],
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.REMOVE,
          },
        ],
      };

      const result = processMapDependencies(map);

      expect(result.Map.actions).toBe(DeleteActions.REMOVE);
      expect(result.Map.Reports).toBeDefined();
      expect(result.Map.Reports).toHaveLength(1);
      expect(result.Map.Reports![0].id).toBe('report1');
    });

    it('should process map with Plots only as DISASSOCIATE action', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Plots: [
          {
            id: 'plot1',
            name: 'Plot 1',
            plot_type: 'SCATTER',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
      };

      const result = processMapDependencies(map);

      expect(result.Map.actions).toBe(DeleteActions.DISASSOCIATE);
      expect(result.Map.Plots).toBeDefined();
      expect(result.Map.Plots).toHaveLength(1);
      expect(result.Map.Plots![0].actions).toBe(DeleteActions.DISASSOCIATE);
    });

    it('should process map with Municipalities only as DISASSOCIATE action', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Municipalities: [
          {
            id: 'mun1',
            name: 'Municipality 1',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
      };

      const result = processMapDependencies(map);

      expect(result.Map.actions).toBe(DeleteActions.DISASSOCIATE);
      expect(result.Map.Municipalities).toBeDefined();
      expect(result.Map.Municipalities).toHaveLength(1);
    });

    it('should process map with both Plots and Municipalities as DISASSOCIATE action', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Plots: [
          {
            id: 'plot1',
            name: 'Plot 1',
            plot_type: 'SCATTER',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
        Municipalities: [
          {
            id: 'mun1',
            name: 'Municipality 1',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
      };

      const result = processMapDependencies(map);

      expect(result.Map.actions).toBe(DeleteActions.DISASSOCIATE);
      expect(result.Map.Plots).toBeDefined();
      expect(result.Map.Municipalities).toBeDefined();
    });

    it('should process map with Reports and Plots, Reports takes precedence', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Reports: [
          {
            id: 'report1',
            name: 'Report 1',
            layers: ['layer1'],
            plots: ['plot1'],
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.REMOVE,
          },
        ],
        Plots: [
          {
            id: 'plot1',
            name: 'Plot 1',
            plot_type: 'SCATTER',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
      };

      const result = processMapDependencies(map);

      expect(result.Map.actions).toBe(DeleteActions.REMOVE);
      expect(result.Map.Reports).toBeDefined();
    });

    it('should process map with MapDatalayers', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        MapDatalayers: [
          {
            key: 'layer1',
            datalayer_id: 'dl1',
            configuration: { opacity: 0.5 },
            actions: DeleteActions.DISASSOCIATE,
            DataLayer: {
              id: 'dl1',
              name: 'DataLayer 1',
              type: 'Feature',
              datasource_id: 'ds1',
              created_at: new Date('2025-01-01'),
              updated_at: new Date('2025-01-02'),
            },
          },
        ],
      };

      const result = processMapDependencies(map);

      expect(result.Map.DataLayers).toBeDefined();
      expect(result.Map.DataLayers).toHaveLength(1);
      expect(result.Map.DataLayers![0].id).toBe('dl1');
    });

    it('should process map with all dependencies', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Reports: [
          {
            id: 'report1',
            name: 'Report 1',
            layers: ['layer1'],
            plots: ['plot1'],
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.REMOVE,
          },
        ],
        Plots: [
          {
            id: 'plot1',
            name: 'Plot 1',
            plot_type: 'SCATTER',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
        Municipalities: [
          {
            id: 'mun1',
            name: 'Municipality 1',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
        MapDatalayers: [
          {
            key: 'layer1',
            datalayer_id: 'dl1',
            configuration: { opacity: 0.5 },
            actions: DeleteActions.DISASSOCIATE,
            DataLayer: {
              id: 'dl1',
              name: 'DataLayer 1',
              type: 'Feature',
              datasource_id: 'ds1',
              created_at: new Date('2025-01-01'),
              updated_at: new Date('2025-01-02'),
            },
          },
        ],
      };

      const result = processMapDependencies(map);

      expect(result.Map.id).toBe('map1');
      expect(result.Map.actions).toBe(DeleteActions.REMOVE);
      expect(result.Map.Reports).toBeDefined();
      expect(result.Map.Plots).toBeDefined();
      expect(result.Map.Municipalities).toBeDefined();
      expect(result.Map.DataLayers).toBeDefined();
    });

    it('should preserve map metadata correctly', () => {
      const createdDate = new Date('2025-01-01');
      const updatedDate = new Date('2025-01-02');

      const map: IMap = {
        id: 'map-test',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: createdDate,
        updated_at: updatedDate,
      };

      const result = processMapDependencies(map);

      expect(result.Map.id).toBe('map-test');
      expect(result.Map.name).toBe('Test Map');
      expect(result.Map.style_url).toBe('http://example.com/style.json');
      expect(result.Map.created_at).toBe(createdDate);
      expect(result.Map.updated_at).toBe(updatedDate);
    });

    it('should process map with MapDatalayers without duplicates', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        MapDatalayers: [
          {
            key: 'layer1',
            datalayer_id: 'dl1',
            configuration: { opacity: 0.5 },
            actions: DeleteActions.DISASSOCIATE,
            DataLayer: {
              id: 'dl1',
              name: 'DataLayer 1',
              type: 'Feature',
              datasource_id: 'ds1',
              created_at: new Date('2025-01-01'),
              updated_at: new Date('2025-01-02'),
            },
          },
          {
            key: 'layer2',
            datalayer_id: 'dl2',
            configuration: { opacity: 0.7 },
            actions: DeleteActions.DISASSOCIATE,
            DataLayer: {
              id: 'dl2',
              name: 'DataLayer 2',
              type: 'Feature',
              datasource_id: 'ds1',
              created_at: new Date('2025-01-01'),
              updated_at: new Date('2025-01-02'),
            },
          },
        ],
      };

      const result = processMapDependencies(map);

      expect(result.Map.DataLayers).toBeDefined();
      expect(result.Map.DataLayers).toHaveLength(2);
      expect(result.Map.DataLayers![0].id).toBe('dl1');
      expect(result.Map.DataLayers![1].id).toBe('dl2');
      expect((result.Map.DataLayers![0] as any).actions).toBe(
        DeleteActions.DISASSOCIATE
      );
      expect((result.Map.DataLayers![1] as any).actions).toBe(
        DeleteActions.DISASSOCIATE
      );
    });

    it('should filter out duplicate MapDatalayers by DataLayer id', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        MapDatalayers: [
          {
            key: 'layer1',
            datalayer_id: 'dl1',
            configuration: { opacity: 0.5 },
            actions: DeleteActions.DISASSOCIATE,
            DataLayer: {
              id: 'dl1',
              name: 'DataLayer 1',
              type: 'Feature',
              datasource_id: 'ds1',
              created_at: new Date('2025-01-01'),
              updated_at: new Date('2025-01-02'),
            },
          },
          {
            key: 'layer1-duplicate',
            datalayer_id: 'dl1',
            configuration: { opacity: 0.6 },
            actions: DeleteActions.DISASSOCIATE,
            DataLayer: {
              id: 'dl1',
              name: 'DataLayer 1',
              type: 'Feature',
              datasource_id: 'ds1',
              created_at: new Date('2025-01-01'),
              updated_at: new Date('2025-01-02'),
            },
          },
          {
            key: 'layer2',
            datalayer_id: 'dl2',
            configuration: { opacity: 0.7 },
            actions: DeleteActions.DISASSOCIATE,
            DataLayer: {
              id: 'dl2',
              name: 'DataLayer 2',
              type: 'Feature',
              datasource_id: 'ds1',
              created_at: new Date('2025-01-01'),
              updated_at: new Date('2025-01-02'),
            },
          },
        ],
      };

      const result = processMapDependencies(map);

      expect(result.Map.DataLayers).toBeDefined();
      expect(result.Map.DataLayers).toHaveLength(2);
      expect(result.Map.DataLayers![0].id).toBe('dl1');
      expect(result.Map.DataLayers![1].id).toBe('dl2');
      expect(
        result.Map.DataLayers!.filter((dl) => dl.id === 'dl1')
      ).toHaveLength(1);
    });

    it('should filter out MapDatalayers with missing or null DataLayer id', () => {
      const map: IMap = {
        id: 'map1',
        name: 'Map 1',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        MapDatalayers: [
          {
            key: 'layer1',
            datalayer_id: 'dl1',
            configuration: { opacity: 0.5 },
            actions: DeleteActions.DISASSOCIATE,
            DataLayer: {
              id: 'dl1',
              name: 'DataLayer 1',
              type: 'Feature',
              datasource_id: 'ds1',
              created_at: new Date('2025-01-01'),
              updated_at: new Date('2025-01-02'),
            },
          },
          {
            key: 'layer-null',
            datalayer_id: 'dl-null',
            configuration: { opacity: 0.5 },
            actions: DeleteActions.DISASSOCIATE,
            DataLayer: {
              id: null as any,
              name: 'DataLayer Null',
              type: 'Feature',
              datasource_id: 'ds1',
              created_at: new Date('2025-01-01'),
              updated_at: new Date('2025-01-02'),
            },
          },
          {
            key: 'layer-undefined',
            datalayer_id: 'dl-undefined',
            configuration: { opacity: 0.5 },
            actions: DeleteActions.DISASSOCIATE,
            DataLayer: {
              name: 'DataLayer Undefined',
              type: 'Feature',
              datasource_id: 'ds1',
              created_at: new Date('2025-01-01'),
              updated_at: new Date('2025-01-02'),
            } as any,
          },
          {
            key: 'layer2',
            datalayer_id: 'dl2',
            configuration: { opacity: 0.7 },
            actions: DeleteActions.DISASSOCIATE,
            DataLayer: {
              id: 'dl2',
              name: 'DataLayer 2',
              type: 'Feature',
              datasource_id: 'ds1',
              created_at: new Date('2025-01-01'),
              updated_at: new Date('2025-01-02'),
            },
          },
        ],
      };

      const result = processMapDependencies(map);

      expect(result.Map.DataLayers).toBeDefined();
      expect(result.Map.DataLayers).toHaveLength(2);
      expect(result.Map.DataLayers![0].id).toBe('dl1');
      expect(result.Map.DataLayers![1].id).toBe('dl2');
      expect(
        result.Map.DataLayers!.every(
          (dl) => dl.id !== null && dl.id !== undefined
        )
      ).toBe(true);
    });
  });

  describe('processMunicipalityDependencies', () => {
    it('should process a municipality with no maps', () => {
      const municipality: IMunicipality = {
        id: 'mun1',
        name: 'Municipality 1',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
      };

      const result = processMunicipalityDependencies(municipality);

      expect(result.Municipality).toBeDefined();
      expect(result.Municipality.id).toBe('mun1');
      expect(result.Municipality.name).toBe('Municipality 1');
      expect(result.Municipality.actions).toBe(DeleteActions.REMOVE);
      expect(result.Municipality.Maps).toBeUndefined();
    });

    it('should process a municipality with maps', () => {
      const municipality: IMunicipality = {
        id: 'mun1',
        name: 'Municipality 1',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [
          {
            id: 'map1',
            name: 'Map 1',
            style_url: 'http://example.com/style.json',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
          } as any,
        ],
      };

      const result = processMunicipalityDependencies(municipality);

      expect(result.Municipality.actions).toBe(DeleteActions.REMOVE);
      expect(result.Municipality.Maps).toBeDefined();
      expect(result.Municipality.Maps).toHaveLength(1);
      expect(result.Municipality.Maps![0].id).toBe('map1');
      expect(result.Municipality.Maps![0].actions).toBe(
        DeleteActions.DISASSOCIATE
      );
    });

    it('should process a municipality with multiple maps', () => {
      const municipality: IMunicipality = {
        id: 'mun1',
        name: 'Municipality 1',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [
          {
            id: 'map1',
            name: 'Map 1',
            style_url: 'http://example.com/style1.json',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
          } as any,
          {
            id: 'map2',
            name: 'Map 2',
            style_url: 'http://example.com/style2.json',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
          } as any,
        ],
      };

      const result = processMunicipalityDependencies(municipality);

      expect(result.Municipality.actions).toBe(DeleteActions.REMOVE);
      expect(result.Municipality.Maps).toHaveLength(2);
      expect(result.Municipality.Maps![0].id).toBe('map1');
      expect(result.Municipality.Maps![1].id).toBe('map2');
      expect(result.Municipality.Maps![0].actions).toBe(
        DeleteActions.DISASSOCIATE
      );
      expect(result.Municipality.Maps![1].actions).toBe(
        DeleteActions.DISASSOCIATE
      );
    });

    it('should preserve municipality metadata', () => {
      const createdDate = new Date('2025-01-01');
      const updatedDate = new Date('2025-01-02');
      const municipality: IMunicipality = {
        id: 'mun-test',
        name: 'Test Municipality',
        created_at: createdDate,
        updated_at: updatedDate,
      };

      const result = processMunicipalityDependencies(municipality);

      expect(result.Municipality.id).toBe('mun-test');
      expect(result.Municipality.name).toBe('Test Municipality');
      expect(result.Municipality.created_at).toBe(createdDate);
      expect(result.Municipality.updated_at).toBe(updatedDate);
    });

    it('should preserve map metadata in municipality maps', () => {
      const createdDate = new Date('2025-01-01');
      const updatedDate = new Date('2025-01-02');
      const municipality: IMunicipality = {
        id: 'mun1',
        name: 'Municipality 1',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [
          {
            id: 'map-test',
            name: 'Test Map',
            style_url: 'http://example.com/style.json',
            created_at: createdDate,
            updated_at: updatedDate,
          } as any,
        ],
      };

      const result = processMunicipalityDependencies(municipality);

      expect(result.Municipality.Maps![0].id).toBe('map-test');
      expect(result.Municipality.Maps![0].name).toBe('Test Map');
      expect(result.Municipality.Maps![0].style_url).toBe(
        'http://example.com/style.json'
      );
      expect(result.Municipality.Maps![0].created_at).toBe(createdDate);
      expect(result.Municipality.Maps![0].updated_at).toBe(updatedDate);
    });

    it('should handle undefined maps gracefully', () => {
      const municipality: IMunicipality = {
        id: 'mun1',
        name: 'Municipality 1',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: undefined,
      };

      const result = processMunicipalityDependencies(municipality);

      expect(result.Municipality.actions).toBe(DeleteActions.REMOVE);
      expect(result.Municipality.Maps).toBeUndefined();
    });

    it('should handle empty maps array', () => {
      const municipality: IMunicipality = {
        id: 'mun1',
        name: 'Municipality 1',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [],
      };

      const result = processMunicipalityDependencies(municipality);

      expect(result.Municipality.actions).toBe(DeleteActions.REMOVE);
      expect(result.Municipality.Maps).toBeUndefined();
    });
  });

  describe('processPlotDependencies', () => {
    it('should process a plot with no dependencies', () => {
      const plot: IPlot = {
        id: 'plot1',
        name: 'Plot 1',
        plot_type: 'SCATTER',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
      };

      const result = processPlotDependencies(plot);

      expect(result.Plot).toBeDefined();
      expect(result.Plot.id).toBe('plot1');
      expect(result.Plot.name).toBe('Plot 1');
      expect(result.Plot.plot_type).toBe('SCATTER');
      expect(result.Plot.actions).toBe(DeleteActions.REMOVE);
      expect(result.Plot.DataLayer).toBeUndefined();
      expect(result.Plot.Maps).toBeUndefined();
    });

    it('should process a plot with a datalayer', () => {
      const plot: IPlot = {
        id: 'plot1',
        name: 'Plot 1',
        plot_type: 'SCATTER',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        dataLayer: {
          id: 'dl1',
          name: 'DataLayer 1',
          datasource_id: 'ds1',
          type: 'vector',
          created_at: new Date('2025-01-01'),
          updated_at: new Date('2025-01-02'),
        },
      } as any;

      const result = processPlotDependencies(plot);

      expect(result.Plot.DataLayer).toBeDefined();
      expect(result.Plot.DataLayer!.id).toBe('dl1');
      expect(result.Plot.DataLayer!.name).toBe('DataLayer 1');
      expect(result.Plot.DataLayer!.actions).toBe(DeleteActions.DISASSOCIATE);
    });

    it('should process a plot with maps', () => {
      const plot: IPlot = {
        id: 'plot1',
        name: 'Plot 1',
        plot_type: 'SCATTER',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [
          {
            id: 'map1',
            name: 'Map 1',
            style_url: 'http://example.com/style.json',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
          } as any,
        ],
      } as any;

      const result = processPlotDependencies(plot);

      expect(result.Plot.Maps).toBeDefined();
      expect(result.Plot.Maps).toHaveLength(1);
      expect(result.Plot.Maps![0].id).toBe('map1');
      expect(result.Plot.Maps![0].actions).toBe(DeleteActions.DISASSOCIATE);
    });

    it('should process a plot with maps and reports', () => {
      const plot: IPlot = {
        id: 'plot1',
        name: 'Plot 1',
        plot_type: 'SCATTER',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [
          {
            id: 'map1',
            name: 'Map 1',
            style_url: 'http://example.com/style.json',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            Reports: [
              {
                id: 'report1',
                name: 'Report 1',
                layers: ['layer1'],
                plots: ['plot1'],
                created_at: new Date('2025-01-01'),
                updated_at: new Date('2025-01-02'),
              },
            ],
          } as any,
        ],
      } as any;

      const result = processPlotDependencies(plot);

      expect(result.Plot.Maps).toBeDefined();
      expect(result.Plot.Maps).toHaveLength(1);
      expect(result.Plot.Maps![0].Reports).toBeDefined();
      expect(result.Plot.Maps![0].Reports).toHaveLength(1);
      expect(result.Plot.Maps![0].Reports![0].id).toBe('report1');
      expect(result.Plot.Maps![0].Reports![0].actions).toBe(
        DeleteActions.DISASSOCIATE
      );
    });

    it('should process a plot with maps and municipalities', () => {
      const plot: IPlot = {
        id: 'plot1',
        name: 'Plot 1',
        plot_type: 'SCATTER',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [
          {
            id: 'map1',
            name: 'Map 1',
            style_url: 'http://example.com/style.json',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
            Municipalities: [
              {
                id: 'mun1',
                name: 'Municipality 1',
                created_at: new Date('2025-01-01'),
                updated_at: new Date('2025-01-02'),
              },
            ],
          } as any,
        ],
      } as any;

      const result = processPlotDependencies(plot);

      expect(result.Plot.Maps).toBeDefined();
      expect(result.Plot.Maps).toHaveLength(1);
      expect(result.Plot.Maps![0].Municipalities).toBeDefined();
      expect(result.Plot.Maps![0].Municipalities).toHaveLength(1);
      expect(result.Plot.Maps![0].Municipalities![0].actions).toBe(
        DeleteActions.DISASSOCIATE
      );
    });

    it('should process a plot with multiple maps', () => {
      const plot: IPlot = {
        id: 'plot1',
        name: 'Plot 1',
        plot_type: 'SCATTER',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [
          {
            id: 'map1',
            name: 'Map 1',
            style_url: 'http://example.com/style1.json',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
          } as any,
          {
            id: 'map2',
            name: 'Map 2',
            style_url: 'http://example.com/style2.json',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
          } as any,
        ],
      } as any;

      const result = processPlotDependencies(plot);

      expect(result.Plot.Maps).toBeDefined();
      expect(result.Plot.Maps).toHaveLength(2);
      expect(result.Plot.Maps![0].id).toBe('map1');
      expect(result.Plot.Maps![1].id).toBe('map2');
      expect(result.Plot.Maps![0].actions).toBe(DeleteActions.DISASSOCIATE);
      expect(result.Plot.Maps![1].actions).toBe(DeleteActions.DISASSOCIATE);
    });

    it('should preserve plot metadata', () => {
      const createdDate = new Date('2025-01-01');
      const updatedDate = new Date('2025-01-02');
      const plot: IPlot = {
        id: 'plot-test',
        name: 'Test Plot',
        plot_type: 'BAR',
        created_at: createdDate,
        updated_at: updatedDate,
      };

      const result = processPlotDependencies(plot);

      expect(result.Plot.id).toBe('plot-test');
      expect(result.Plot.name).toBe('Test Plot');
      expect(result.Plot.plot_type).toBe('BAR');
      expect(result.Plot.created_at).toBe(createdDate);
      expect(result.Plot.updated_at).toBe(updatedDate);
    });

    it('should handle undefined Maps gracefully', () => {
      const plot: IPlot = {
        id: 'plot1',
        name: 'Plot 1',
        plot_type: 'SCATTER',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: undefined,
      } as any;

      const result = processPlotDependencies(plot);

      expect(result.Plot.actions).toBe(DeleteActions.REMOVE);
      expect(result.Plot.Maps).toBeUndefined();
    });

    it('should handle empty Maps array', () => {
      const plot: IPlot = {
        id: 'plot1',
        name: 'Plot 1',
        plot_type: 'SCATTER',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [],
      } as any;

      const result = processPlotDependencies(plot);

      expect(result.Plot.actions).toBe(DeleteActions.REMOVE);
      expect(result.Plot.Maps).toBeUndefined();
    });

    it('should process a plot with datalayer and maps together', () => {
      const plot: IPlot = {
        id: 'plot1',
        name: 'Plot 1',
        plot_type: 'SCATTER',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        dataLayer: {
          id: 'dl1',
          name: 'DataLayer 1',
          datasource_id: 'ds1',
          type: 'vector',
          created_at: new Date('2025-01-01'),
          updated_at: new Date('2025-01-02'),
        },
        Maps: [
          {
            id: 'map1',
            name: 'Map 1',
            style_url: 'http://example.com/style.json',
            created_at: new Date('2025-01-01'),
            updated_at: new Date('2025-01-02'),
          } as any,
        ],
      } as any;

      const result = processPlotDependencies(plot);

      expect(result.Plot.DataLayer).toBeDefined();
      expect(result.Plot.DataLayer!.id).toBe('dl1');
      expect(result.Plot.DataLayer!.actions).toBe(DeleteActions.DISASSOCIATE);
      expect(result.Plot.Maps).toBeDefined();
      expect(result.Plot.Maps).toHaveLength(1);
      expect(result.Plot.Maps![0].actions).toBe(DeleteActions.DISASSOCIATE);
    });

    it('should preserve map metadata within plot', () => {
      const mapCreatedDate = new Date('2025-01-01');
      const mapUpdatedDate = new Date('2025-01-02');
      const plot: IPlot = {
        id: 'plot1',
        name: 'Plot 1',
        plot_type: 'SCATTER',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Maps: [
          {
            id: 'map-test',
            name: 'Test Map',
            style_url: 'http://example.com/style.json',
            created_at: mapCreatedDate,
            updated_at: mapUpdatedDate,
          } as any,
        ],
      } as any;

      const result = processPlotDependencies(plot);

      expect(result.Plot.Maps![0].id).toBe('map-test');
      expect(result.Plot.Maps![0].name).toBe('Test Map');
      expect(result.Plot.Maps![0].style_url).toBe(
        'http://example.com/style.json'
      );
      expect(result.Plot.Maps![0].created_at).toBe(mapCreatedDate);
      expect(result.Plot.Maps![0].updated_at).toBe(mapUpdatedDate);
    });

    it('should preserve datalayer metadata within plot', () => {
      const dlCreatedDate = new Date('2025-01-01');
      const dlUpdatedDate = new Date('2025-01-02');
      const plot: IPlot = {
        id: 'plot1',
        name: 'Plot 1',
        plot_type: 'SCATTER',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        dataLayer: {
          id: 'dl-test',
          name: 'Test DataLayer',
          datasource_id: 'ds1',
          type: 'vector',
          created_at: dlCreatedDate,
          updated_at: dlUpdatedDate,
        },
      } as any;

      const result = processPlotDependencies(plot);

      expect(result.Plot.DataLayer!.id).toBe('dl-test');
      expect(result.Plot.DataLayer!.name).toBe('Test DataLayer');
      expect(result.Plot.DataLayer!.datasource_id).toBe('ds1');
      expect(result.Plot.DataLayer!.type).toBe('vector');
      expect(result.Plot.DataLayer!.created_at).toBe(dlCreatedDate);
      expect(result.Plot.DataLayer!.updated_at).toBe(dlUpdatedDate);
    });
  });

  describe('processMapLayerDependencies', () => {
    it('should return null when MapDatalayers is empty', () => {
      const map: IMap = {
        id: 'map-1',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        MapDatalayers: [],
      } as any;

      const result = processMapLayerDependencies(map as any);

      expect(result).toBeNull();
    });

    it('should return null when MapDatalayers is undefined', () => {
      const map: IMap = {
        id: 'map-1',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
      } as any;

      const result = processMapLayerDependencies(map as any);

      expect(result).toBeNull();
    });

    it('should process map layer with no reports', () => {
      const mapCreatedDate = new Date('2025-01-01');
      const mapUpdatedDate = new Date('2025-01-02');
      const map: IMap = {
        id: 'map-1',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: mapCreatedDate,
        updated_at: mapUpdatedDate,
        MapDatalayers: [
          {
            key: 'datalayer-123-circle',
            datalayer_id: 'datalayer-123',
            configuration: { name: 'Test Layer', type: 'circle' },
          } as any,
        ],
      } as any;

      const result = processMapLayerDependencies(map as any);

      expect(result).toBeDefined();
      expect(result?.Layer).toBeDefined();
      expect(result?.Layer.key).toBe('datalayer-123-circle');
      expect(result?.Layer.name).toBe('Test Layer');
      expect(result?.Layer.actions).toBe(DeleteActions.REMOVE);
      expect(result?.Layer.Map.id).toBe('map-1');
      expect(result?.Layer.Map.name).toBe('Test Map');
      expect(result?.Layer.Map.style_url).toBe('http://example.com/style.json');
      expect(result?.Layer.Map.created_at).toBe(mapCreatedDate);
      expect(result?.Layer.Map.updated_at).toBe(mapUpdatedDate);
      expect(result?.Layer.Map.actions).toBe(DeleteActions.DISASSOCIATE);
      expect(result?.Layer.Map.Reports).toBeUndefined();
    });

    it('should process map layer with multiple reports', () => {
      const mapCreatedDate = new Date('2025-01-01');
      const mapUpdatedDate = new Date('2025-01-02');
      const reportCreatedDate = new Date('2025-01-10');
      const reportUpdatedDate = new Date('2025-01-11');
      const map: IMap = {
        id: 'map-1',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: mapCreatedDate,
        updated_at: mapUpdatedDate,
        MapDatalayers: [
          {
            key: 'datalayer-456-polygon',
            datalayer_id: 'datalayer-456',
            configuration: { name: 'Layer 2', type: 'polygon' },
          } as any,
        ],
        Reports: [
          {
            id: 'report-1',
            name: 'Report 1',
            layers: ['datalayer-456-polygon'],
            plots: ['plot-1'],
            created_at: reportCreatedDate,
            updated_at: reportUpdatedDate,
          } as any,
          {
            id: 'report-2',
            name: 'Report 2',
            layers: ['datalayer-456-polygon', 'other-layer'],
            plots: [],
            created_at: reportCreatedDate,
            updated_at: reportUpdatedDate,
          } as any,
        ],
      } as any;

      const result = processMapLayerDependencies(map as any);

      expect(result).toBeDefined();
      expect(result?.Layer).toBeDefined();
      expect(result?.Layer.key).toBe('datalayer-456-polygon');
      expect(result?.Layer.Map.Reports).toHaveLength(2);
      expect(result?.Layer.Map.Reports![0].id).toBe('report-1');
      expect(result?.Layer.Map.Reports![0].name).toBe('Report 1');
      expect(result?.Layer.Map.Reports![0].layers).toEqual([
        'datalayer-456-polygon',
      ]);
      expect(result?.Layer.Map.Reports![0].plots).toEqual(['plot-1']);
      expect(result?.Layer.Map.Reports![0].created_at).toBe(reportCreatedDate);
      expect(result?.Layer.Map.Reports![0].updated_at).toBe(reportUpdatedDate);
      expect(result?.Layer.Map.Reports![0].actions).toBe(
        DeleteActions.DISASSOCIATE
      );
      expect(result?.Layer.Map.Reports![1].id).toBe('report-2');
      expect(result?.Layer.Map.Reports![1].layers).toEqual([
        'datalayer-456-polygon',
        'other-layer',
      ]);
    });

    it('should process only the first MapDatalayer when multiple exist', () => {
      const map: IMap = {
        id: 'map-1',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        MapDatalayers: [
          {
            key: 'datalayer-123-circle',
            datalayer_id: 'datalayer-123',
            configuration: { name: 'Layer 1' },
          } as any,
          {
            key: 'datalayer-456-polygon',
            datalayer_id: 'datalayer-456',
            configuration: { name: 'Layer 2' },
          } as any,
        ],
      } as any;

      const result = processMapLayerDependencies(map as any);

      expect(result).toBeDefined();
      expect(result?.Layer.key).toBe('datalayer-123-circle');
      expect(result?.Layer.name).toBe('Layer 1');
    });

    it('should set correct action type for layer and map', () => {
      const map: IMap = {
        id: 'map-1',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        MapDatalayers: [
          {
            key: 'datalayer-789-line',
            datalayer_id: 'datalayer-789',
            configuration: { name: 'Layer 3' },
          } as any,
        ],
        Reports: [
          {
            id: 'report-1',
            name: 'Report 1',
            layers: ['datalayer-789-line'],
            plots: [],
            created_at: new Date('2025-01-10'),
            updated_at: new Date('2025-01-11'),
          } as any,
        ],
      } as any;

      const result = processMapLayerDependencies(map as any);

      expect(result?.Layer.actions).toBe(DeleteActions.REMOVE);
      expect(result?.Layer.Map.actions).toBe(DeleteActions.DISASSOCIATE);
      expect(result?.Layer.Map.Reports![0].actions).toBe(
        DeleteActions.DISASSOCIATE
      );
    });
  });

  describe('processMapPlotDependencies', () => {
    it('should return null when Plots is empty', () => {
      const map: IMap = {
        id: 'map-1',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Plots: [],
      } as any;

      const result = processMapPlotDependencies(map as any);

      expect(result).toBeNull();
    });

    it('should return null when Plots is undefined', () => {
      const map: IMap = {
        id: 'map-1',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
      } as any;

      const result = processMapPlotDependencies(map as any);

      expect(result).toBeNull();
    });

    it('should process map plot with no reports', () => {
      const mapCreatedDate = new Date('2025-01-01');
      const mapUpdatedDate = new Date('2025-01-02');
      const map: IMap = {
        id: 'map-1',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: mapCreatedDate,
        updated_at: mapUpdatedDate,
        Plots: [
          {
            id: 'plot-123',
            name: 'Test Plot',
            plot_type: 'chart',
            data_layer_id: 'datalayer-123',
            created_at: new Date('2025-01-05'),
            updated_at: new Date('2025-01-06'),
          } as any,
        ],
      } as any;

      const result = processMapPlotDependencies(map as any);

      expect(result).toBeDefined();
      expect(result?.Plot).toBeDefined();
      expect(result?.Plot.id).toBe('plot-123');
      expect(result?.Plot.name).toBe('Test Plot');
      expect(result?.Plot.plot_type).toBe('chart');
      expect(result?.Plot.data_layer_id).toBe('datalayer-123');
      expect(result?.Plot.actions).toBe(DeleteActions.REMOVE);
      expect(result?.Plot.Map.id).toBe('map-1');
      expect(result?.Plot.Map.name).toBe('Test Map');
      expect(result?.Plot.Map.style_url).toBe('http://example.com/style.json');
      expect(result?.Plot.Map.created_at).toBe(mapCreatedDate);
      expect(result?.Plot.Map.updated_at).toBe(mapUpdatedDate);
      expect(result?.Plot.Map.actions).toBe(DeleteActions.DISASSOCIATE);
      expect(result?.Plot.Map.Reports).toBeUndefined();
    });

    it('should process map plot with multiple reports', () => {
      const mapCreatedDate = new Date('2025-01-01');
      const mapUpdatedDate = new Date('2025-01-02');
      const reportCreatedDate = new Date('2025-01-10');
      const reportUpdatedDate = new Date('2025-01-11');
      const map: IMap = {
        id: 'map-1',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: mapCreatedDate,
        updated_at: mapUpdatedDate,
        Plots: [
          {
            id: 'plot-456',
            name: 'Test Plot 2',
            plot_type: 'table',
            data_layer_id: 'datalayer-456',
            created_at: new Date('2025-01-05'),
            updated_at: new Date('2025-01-06'),
          } as any,
        ],
        Reports: [
          {
            id: 'report-1',
            name: 'Report 1',
            layers: ['layer-1'],
            plots: ['plot-456'],
            created_at: reportCreatedDate,
            updated_at: reportUpdatedDate,
          } as any,
          {
            id: 'report-2',
            name: 'Report 2',
            layers: [],
            plots: ['plot-456', 'plot-789'],
            created_at: reportCreatedDate,
            updated_at: reportUpdatedDate,
          } as any,
        ],
      } as any;

      const result = processMapPlotDependencies(map as any);

      expect(result).toBeDefined();
      expect(result?.Plot).toBeDefined();
      expect(result?.Plot.id).toBe('plot-456');
      expect(result?.Plot.Map.Reports).toHaveLength(2);
      expect(result?.Plot.Map.Reports![0].id).toBe('report-1');
      expect(result?.Plot.Map.Reports![0].name).toBe('Report 1');
      expect(result?.Plot.Map.Reports![0].plots).toEqual(['plot-456']);
      expect(result?.Plot.Map.Reports![0].created_at).toBe(reportCreatedDate);
      expect(result?.Plot.Map.Reports![0].updated_at).toBe(reportUpdatedDate);
      expect(result?.Plot.Map.Reports![0].actions).toBe(
        DeleteActions.DISASSOCIATE
      );
      expect(result?.Plot.Map.Reports![1].id).toBe('report-2');
      expect(result?.Plot.Map.Reports![1].plots).toEqual([
        'plot-456',
        'plot-789',
      ]);
    });

    it('should process only the first Plot when multiple exist', () => {
      const map: IMap = {
        id: 'map-1',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Plots: [
          {
            id: 'plot-1',
            name: 'Plot 1',
            plot_type: 'chart',
            data_layer_id: 'datalayer-1',
            created_at: new Date('2025-01-05'),
            updated_at: new Date('2025-01-06'),
          } as any,
          {
            id: 'plot-2',
            name: 'Plot 2',
            plot_type: 'table',
            data_layer_id: 'datalayer-2',
            created_at: new Date('2025-01-05'),
            updated_at: new Date('2025-01-06'),
          } as any,
        ],
      } as any;

      const result = processMapPlotDependencies(map as any);

      expect(result).toBeDefined();
      expect(result?.Plot.id).toBe('plot-1');
      expect(result?.Plot.name).toBe('Plot 1');
    });

    it('should set correct action type for plot and map', () => {
      const map: IMap = {
        id: 'map-1',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: new Date('2025-01-01'),
        updated_at: new Date('2025-01-02'),
        Plots: [
          {
            id: 'plot-789',
            name: 'Plot 3',
            plot_type: 'gauge',
            data_layer_id: 'datalayer-789',
            created_at: new Date('2025-01-05'),
            updated_at: new Date('2025-01-06'),
          } as any,
        ],
        Reports: [
          {
            id: 'report-1',
            name: 'Report 1',
            layers: [],
            plots: ['plot-789'],
            created_at: new Date('2025-01-10'),
            updated_at: new Date('2025-01-11'),
          } as any,
        ],
      } as any;

      const result = processMapPlotDependencies(map as any);

      expect(result?.Plot.actions).toBe(DeleteActions.REMOVE);
      expect(result?.Plot.Map.actions).toBe(DeleteActions.DISASSOCIATE);
      expect(result?.Plot.Map.Reports![0].actions).toBe(
        DeleteActions.DISASSOCIATE
      );
    });
  });
});
