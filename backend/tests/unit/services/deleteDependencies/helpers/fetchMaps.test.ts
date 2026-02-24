// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Op } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Map as MapModel } from '../../../../../src/models/map.model';
import { MapDatalayer } from '../../../../../src/models/mapDatalayer.model';
import { Municipality } from '../../../../../src/models/municipality.model';
import { Plot } from '../../../../../src/models/plot.model';
import { Report } from '../../../../../src/models/report.model';
import {
  fetchMapsByPlots,
  fetchMapsByStyleUrl,
  MAP_INCLUDES,
} from '../../../../../src/services/deleteDependencies/helpers/fetchMaps';

vi.mock('../../../../../src/models/map.model');
vi.mock('../../../../../src/models/mapDatalayer.model');
vi.mock('../../../../../src/models/municipality.model');
vi.mock('../../../../../src/models/plot.model');
vi.mock('../../../../../src/models/report.model');

describe('fetchMaps helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('MAP_INCLUDES constant', () => {
    it('should define the correct include structure for MapDatalayers', () => {
      const mapDatalayerInclude = MAP_INCLUDES.find(
        (include: any) => include.model === MapDatalayer
      );
      expect(mapDatalayerInclude).toBeDefined();
      expect(mapDatalayerInclude?.as).toBe('MapDatalayers');
      expect(mapDatalayerInclude?.attributes).toEqual([
        'key',
        'id',
        'datalayer_id',
        'configuration',
      ]);
      expect(mapDatalayerInclude?.required).toBe(false);
    });

    it('should define the correct include structure for Municipalities', () => {
      const municipalityInclude = MAP_INCLUDES.find(
        (include: any) => include.model === Municipality
      );
      expect(municipalityInclude).toBeDefined();
      expect(municipalityInclude?.as).toBe('Municipalities');
      expect(municipalityInclude?.attributes).toEqual([
        'id',
        'name',
        'created_at',
        'updated_at',
      ]);
    });

    it('should define the correct include structure for Reports', () => {
      const reportInclude = MAP_INCLUDES.find(
        (include: any) => include.model === Report
      );
      expect(reportInclude).toBeDefined();
      expect(reportInclude?.as).toBe('Reports');
      expect(reportInclude?.attributes).toEqual([
        'id',
        'name',
        'layers',
        'plots',
        'created_at',
        'updated_at',
      ]);
    });

    it('should define the correct include structure for Plots', () => {
      const plotInclude = MAP_INCLUDES.find(
        (include: any) => include.model === Plot
      );
      expect(plotInclude).toBeDefined();
      expect(plotInclude?.attributes).toEqual([
        'id',
        'name',
        'plot_type',
        'created_at',
        'updated_at',
      ]);
    });

    it('should have 4 includes configured', () => {
      expect(MAP_INCLUDES).toHaveLength(4);
    });
  });

  describe('fetchMapsByStyleUrl', () => {
    it('should return empty array when dataLayerIds is empty', async () => {
      const result = await fetchMapsByStyleUrl([]);
      expect(result).toEqual([]);
      expect(MapModel.findAll).not.toHaveBeenCalled();
    });

    it('should call MapModel.findAll with correct parameters', async () => {
      const dataLayerIds = ['url1', 'url2', 'url3'];
      const mockMaps = [
        {
          id: '1',
          name: 'Map 1',
          style_url: 'url1',
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          id: '2',
          name: 'Map 2',
          style_url: 'url2',
          created_at: new Date(),
          updated_at: new Date(),
        },
      ];

      (MapModel.findAll as any).mockResolvedValue(mockMaps);

      const result = await fetchMapsByStyleUrl(dataLayerIds);

      expect(MapModel.findAll).toHaveBeenCalledWith({
        where: {
          style_url: { [Op.in]: dataLayerIds },
        },
        attributes: ['id', 'name', 'style_url', 'created_at', 'updated_at'],
        include: MAP_INCLUDES,
      });

      expect(result).toEqual(mockMaps);
    });

    it('should return maps with includes when called with valid dataLayerIds', async () => {
      const dataLayerIds = ['style1'];
      const mockMapWithIncludes = {
        id: '1',
        name: 'Test Map',
        style_url: 'style1',
        created_at: new Date(),
        updated_at: new Date(),
        MapDatalayers: [
          { key: 'layer1', datalayer_id: '1', configuration: {} },
        ],
        Municipalities: [{ id: '1', name: 'Madrid' }],
        Reports: [{ id: '1', name: 'Report 1', layers: [], plots: [] }],
      };

      (MapModel.findAll as any).mockResolvedValue([mockMapWithIncludes]);

      const result = await fetchMapsByStyleUrl(dataLayerIds);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual(mockMapWithIncludes);
    });

    it('should handle errors from database query', async () => {
      const dataLayerIds = ['url1'];
      const dbError = new Error('Database connection failed');

      (MapModel.findAll as any).mockRejectedValue(dbError);

      await expect(fetchMapsByStyleUrl(dataLayerIds)).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should handle single dataLayerId', async () => {
      const dataLayerIds = ['singleUrl'];
      (MapModel.findAll as any).mockResolvedValue([]);

      await fetchMapsByStyleUrl(dataLayerIds);

      expect(MapModel.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            style_url: { [Op.in]: dataLayerIds },
          },
        })
      );
    });
  });

  describe('fetchMapsByPlots', () => {
    it('should return empty array when plotIds is empty', async () => {
      const result = await fetchMapsByPlots([]);
      expect(result).toEqual([]);
      expect(MapModel.findAll).not.toHaveBeenCalled();
    });

    it('should call MapModel.findAll with correct include for plots', async () => {
      const plotIds = ['plot1', 'plot2'];
      const mockMaps = [
        {
          id: '1',
          name: 'Map 1',
          style_url: 'url1',
          created_at: new Date(),
          updated_at: new Date(),
        },
      ];

      (MapModel.findAll as any).mockResolvedValue(mockMaps);

      const result = await fetchMapsByPlots(plotIds);

      const callArgs = (MapModel.findAll as any).mock.calls[0][0];
      expect(callArgs.attributes).toEqual([
        'id',
        'name',
        'style_url',
        'created_at',
        'updated_at',
      ]);
      expect(callArgs.include).toBeDefined();
      expect(callArgs.include).toHaveLength(4);

      // Check that Plot include has required: true
      const plotInclude = callArgs.include.find(
        (inc: any) => inc.model === Plot
      );
      expect(plotInclude?.where).toEqual({ id: { [Op.in]: plotIds } });
      expect(plotInclude?.required).toBe(true);

      expect(result).toEqual(mockMaps);
    });

    it('should return maps with all includes when called with valid plotIds', async () => {
      const plotIds = ['plot1'];
      const mockMapWithIncludes = {
        id: '1',
        name: 'Test Map',
        style_url: 'url1',
        created_at: new Date(),
        updated_at: new Date(),
        Plots: [{ id: 'plot1', name: 'Plot 1', plot_type: 'residential' }],
        MapDatalayers: [
          { key: 'layer1', datalayer_id: '1', configuration: {} },
        ],
        Municipalities: [{ id: '1', name: 'Barcelona' }],
        Reports: [{ id: '1', name: 'Report 1', layers: [], plots: [] }],
      };

      (MapModel.findAll as any).mockResolvedValue([mockMapWithIncludes]);

      const result = await fetchMapsByPlots(plotIds);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual(mockMapWithIncludes);
    });

    it('should handle errors from database query', async () => {
      const plotIds = ['plot1'];
      const dbError = new Error('Database connection failed');

      (MapModel.findAll as any).mockRejectedValue(dbError);

      await expect(fetchMapsByPlots(plotIds)).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should set Plot include as required true', async () => {
      const plotIds = ['plot1'];
      (MapModel.findAll as any).mockResolvedValue([]);

      await fetchMapsByPlots(plotIds);

      const callArgs = (MapModel.findAll as any).mock.calls[0][0];
      const plotInclude = callArgs.include.find(
        (inc: any) => inc.model === Plot
      );
      expect(plotInclude?.required).toBe(true);
    });

    it('should include MapDatalayers with required false', async () => {
      const plotIds = ['plot1'];
      (MapModel.findAll as any).mockResolvedValue([]);

      await fetchMapsByPlots(plotIds);

      const callArgs = (MapModel.findAll as any).mock.calls[0][0];
      const datalayerInclude = callArgs.include.find(
        (inc: any) => inc.model === MapDatalayer
      );
      expect(datalayerInclude?.required).toBe(false);
    });

    it('should handle multiple plotIds', async () => {
      const plotIds = ['plot1', 'plot2', 'plot3'];
      (MapModel.findAll as any).mockResolvedValue([]);

      await fetchMapsByPlots(plotIds);

      const callArgs = (MapModel.findAll as any).mock.calls[0][0];
      const plotInclude = callArgs.include.find(
        (inc: any) => inc.model === Plot
      );
      expect(plotInclude?.where).toEqual({ id: { [Op.in]: plotIds } });
    });
  });

  describe('Edge cases and integration', () => {
    it('should handle large array of dataLayerIds in fetchMapsByStyleUrl', async () => {
      const largeArray = Array.from({ length: 1000 }, (_, i) => `url${i}`);
      (MapModel.findAll as any).mockResolvedValue([]);

      await fetchMapsByStyleUrl(largeArray);

      const callArgs = (MapModel.findAll as any).mock.calls[0][0];
      expect(callArgs.where.style_url[Op.in]).toHaveLength(1000);
    });

    it('should handle large array of plotIds in fetchMapsByPlots', async () => {
      const largeArray = Array.from({ length: 1000 }, (_, i) => `plot${i}`);
      (MapModel.findAll as any).mockResolvedValue([]);

      await fetchMapsByPlots(largeArray);

      const callArgs = (MapModel.findAll as any).mock.calls[0][0];
      const plotInclude = callArgs.include.find(
        (inc: any) => inc.model === Plot
      );
      expect(plotInclude?.where.id[Op.in]).toHaveLength(1000);
    });
  });
});
