// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataLayer } from '../../../../src/models/dataLayer.model';
import { Map as MapModel } from '../../../../src/models/map.model';
import { Plot } from '../../../../src/models/plot.model';
import { analyzePlotDependencies } from '../../../../src/services/deleteDependencies/deletePlot.service';
import { fetchMapsByPlots } from '../../../../src/services/deleteDependencies/helpers/fetchMaps';
import {
  DeleteActions,
  IPlotDependenciesResponse,
} from '../../../../src/types/deleteDependencies.types';
import { processPlotDependencies } from '../../../../src/utils/deleteDependencies/processDependencieshelper';

vi.mock('../../../../src/models/plot.model');
vi.mock('../../../../src/models/dataLayer.model');
vi.mock('../../../../src/models/map.model');
vi.mock('../../../../src/utils/deleteDependencies/processDependencieshelper');
vi.mock('../../../../src/services/deleteDependencies/helpers/fetchMaps');

describe('analyzePlotDependencies', () => {
  const mockDataLayerId = 'data-layer-123';
  const mockPlotId = 'plot-123';
  const mockNow = new Date('2025-01-22T10:00:00Z');

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should throw error if dataLayerId is missing', async () => {
    await expect(analyzePlotDependencies('', mockPlotId)).rejects.toThrow(
      'dataLayerId is required'
    );
  });

  it('should throw error if plotId is missing', async () => {
    await expect(analyzePlotDependencies(mockDataLayerId, '')).rejects.toThrow(
      'plotId is required'
    );
  });

  it('should throw error if both dataLayerId and plotId are missing', async () => {
    await expect(analyzePlotDependencies('', '')).rejects.toThrow(
      'dataLayerId is required'
    );
  });

  it('should throw error if DataLayer does not exist', async () => {
    vi.mocked(DataLayer.findByPk).mockResolvedValue(null);

    await expect(
      analyzePlotDependencies(mockDataLayerId, mockPlotId)
    ).rejects.toThrow('DataLayer not found');

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
  });

  it('should throw error if Plot does not exist in DataLayer', async () => {
    const mockDataLayer = {
      id: mockDataLayerId,
      name: 'Test DataLayer',
    };

    vi.mocked(DataLayer.findByPk).mockResolvedValue(mockDataLayer as any);
    vi.mocked(Plot.findOne).mockResolvedValue(null);

    await expect(
      analyzePlotDependencies(mockDataLayerId, mockPlotId)
    ).rejects.toThrow('Plot not found');

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findOne).toHaveBeenCalledWith({
      where: { id: mockPlotId, data_layer_id: mockDataLayerId },
    });
  });

  it('should throw error if fetchPlotWithRelations returns null', async () => {
    const mockDataLayer = {
      id: mockDataLayerId,
      name: 'Test DataLayer',
    };

    const mockPlot = {
      id: mockPlotId,
      name: 'Test Plot',
    };

    vi.mocked(DataLayer.findByPk).mockResolvedValue(mockDataLayer as any);
    vi.mocked(Plot.findOne).mockResolvedValue(mockPlot as any);
    vi.mocked(Plot.findByPk).mockResolvedValue(null);

    await expect(
      analyzePlotDependencies(mockDataLayerId, mockPlotId)
    ).rejects.toThrow('Plot not found');
  });

  it('should return dependencies with maps', async () => {
    const mockDataLayer = {
      id: mockDataLayerId,
      name: 'Test DataLayer',
    };

    const mockPlot = {
      id: mockPlotId,
      name: 'Test Plot',
    };

    const mockPlotWithRelations = {
      toJSON: vi.fn().mockReturnValue({
        id: mockPlotId,
        name: 'Test Plot',
        plot_type: 'scatter',
        created_at: mockNow,
        updated_at: mockNow,
        data_layer_id: mockDataLayerId,
      }),
    };

    const mockMaps = [
      {
        id: 'map-1',
        name: 'Map 1',
        created_at: mockNow,
        updated_at: mockNow,
        toJSON: vi.fn().mockReturnValue({
          id: 'map-1',
          name: 'Map 1',
          created_at: mockNow,
          updated_at: mockNow,
        }),
      },
      {
        id: 'map-2',
        name: 'Map 2',
        created_at: mockNow,
        updated_at: mockNow,
        toJSON: vi.fn().mockReturnValue({
          id: 'map-2',
          name: 'Map 2',
          created_at: mockNow,
          updated_at: mockNow,
        }),
      },
    ];

    const mockDependencies = {
      Plot: {
        id: mockPlotId,
        name: 'Test Plot',
        plot_type: 'scatter',
        created_at: mockNow,
        updated_at: mockNow,
        data_layer_id: mockDataLayerId,
        Maps: [
          { id: 'map-1', name: 'Map 1' },
          { id: 'map-2', name: 'Map 2' },
        ],
        actions: DeleteActions.DISASSOCIATE,
      },
    };

    vi.mocked(DataLayer.findByPk).mockResolvedValue(mockDataLayer as any);
    vi.mocked(Plot.findOne).mockResolvedValue(mockPlot as any);
    vi.mocked(Plot.findByPk).mockResolvedValue(mockPlotWithRelations as any);
    vi.mocked(fetchMapsByPlots).mockResolvedValue(mockMaps as any);
    vi.mocked(processPlotDependencies).mockReturnValue(
      mockDependencies as unknown as IPlotDependenciesResponse
    );

    const result = await analyzePlotDependencies(mockDataLayerId, mockPlotId);

    expect(result).toEqual(mockDependencies);
    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findOne).toHaveBeenCalledWith({
      where: { id: mockPlotId, data_layer_id: mockDataLayerId },
    });
    expect(Plot.findByPk).toHaveBeenCalledWith(mockPlotId, {
      attributes: [
        'id',
        'name',
        'plot_type',
        'created_at',
        'updated_at',
        'data_layer_id',
      ],
      include: expect.any(Array),
    });
    expect(fetchMapsByPlots).toHaveBeenCalledWith([mockPlotId]);
    expect(processPlotDependencies).toHaveBeenCalled();
  });

  it('should return dependencies without maps when plot has no map relations', async () => {
    const mockDataLayer = {
      id: mockDataLayerId,
      name: 'Test DataLayer',
    };

    const mockPlot = {
      id: mockPlotId,
      name: 'Test Plot',
    };

    const mockPlotWithRelations = {
      toJSON: vi.fn().mockReturnValue({
        id: mockPlotId,
        name: 'Test Plot',
        plot_type: 'scatter',
        created_at: mockNow,
        updated_at: mockNow,
        data_layer_id: mockDataLayerId,
      }),
    };

    const mockDependencies = {
      Plot: {
        id: mockPlotId,
        name: 'Test Plot',
        plot_type: 'scatter',
        created_at: mockNow,
        updated_at: mockNow,
        data_layer_id: mockDataLayerId,
        Maps: [],
        actions: DeleteActions.REMOVE,
      },
    };

    vi.mocked(DataLayer.findByPk).mockResolvedValue(mockDataLayer as any);
    vi.mocked(Plot.findOne).mockResolvedValue(mockPlot as any);
    vi.mocked(Plot.findByPk).mockResolvedValue(mockPlotWithRelations as any);
    vi.mocked(fetchMapsByPlots).mockResolvedValue([]);
    vi.mocked(processPlotDependencies).mockReturnValue(
      mockDependencies as unknown as IPlotDependenciesResponse
    );

    const result = await analyzePlotDependencies(mockDataLayerId, mockPlotId);

    expect(result).toEqual(mockDependencies);
    expect(fetchMapsByPlots).toHaveBeenCalledWith([mockPlotId]);
    expect(processPlotDependencies).toHaveBeenCalled();
  });

  it('should handle null dataLayerId parameter', async () => {
    await expect(
      analyzePlotDependencies(null as any, mockPlotId)
    ).rejects.toThrow('dataLayerId is required');
  });

  it('should handle null plotId parameter', async () => {
    await expect(
      analyzePlotDependencies(mockDataLayerId, null as any)
    ).rejects.toThrow('plotId is required');
  });

  it('should handle undefined dataLayerId parameter', async () => {
    await expect(
      analyzePlotDependencies(undefined as any, mockPlotId)
    ).rejects.toThrow('dataLayerId is required');
  });

  it('should handle undefined plotId parameter', async () => {
    await expect(
      analyzePlotDependencies(mockDataLayerId, undefined as any)
    ).rejects.toThrow('plotId is required');
  });

  it('should throw error if processPlotDependencies fails', async () => {
    const mockDataLayer = {
      id: mockDataLayerId,
      name: 'Test DataLayer',
    };

    const mockPlot = {
      id: mockPlotId,
      name: 'Test Plot',
    };

    const mockPlotWithRelations = {
      toJSON: vi.fn().mockReturnValue({
        id: mockPlotId,
        name: 'Test Plot',
        plot_type: 'scatter',
        created_at: mockNow,
        updated_at: mockNow,
        data_layer_id: mockDataLayerId,
      }),
    };

    vi.mocked(DataLayer.findByPk).mockResolvedValue(mockDataLayer as any);
    vi.mocked(Plot.findOne).mockResolvedValue(mockPlot as any);
    vi.mocked(Plot.findByPk).mockResolvedValue(mockPlotWithRelations as any);
    vi.mocked(fetchMapsByPlots).mockResolvedValue([]);
    vi.mocked(processPlotDependencies).mockImplementation(() => {
      throw new Error('Processing failed');
    });

    await expect(
      analyzePlotDependencies(mockDataLayerId, mockPlotId)
    ).rejects.toThrow('Processing failed');
  });

  it('should call Plot.findByPk with correct include configuration', async () => {
    const mockDataLayer = {
      id: mockDataLayerId,
      name: 'Test DataLayer',
    };

    const mockPlot = {
      id: mockPlotId,
      name: 'Test Plot',
    };

    const mockPlotWithRelations = {
      toJSON: vi.fn().mockReturnValue({
        id: mockPlotId,
        name: 'Test Plot',
        plot_type: 'scatter',
        created_at: mockNow,
        updated_at: mockNow,
        data_layer_id: mockDataLayerId,
      }),
    };

    vi.mocked(DataLayer.findByPk).mockResolvedValue(mockDataLayer as any);
    vi.mocked(Plot.findOne).mockResolvedValue(mockPlot as any);
    vi.mocked(Plot.findByPk).mockResolvedValue(mockPlotWithRelations as any);
    vi.mocked(fetchMapsByPlots).mockResolvedValue([]);
    vi.mocked(processPlotDependencies).mockReturnValue({} as any);

    await analyzePlotDependencies(mockDataLayerId, mockPlotId);

    expect(Plot.findByPk).toHaveBeenCalledWith(mockPlotId, {
      attributes: [
        'id',
        'name',
        'plot_type',
        'created_at',
        'updated_at',
        'data_layer_id',
      ],
      include: expect.any(Array),
    });

    const callArgs = vi.mocked(Plot.findByPk).mock.calls[0]?.[1];
    if (callArgs) {
      expect(callArgs.include).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            model: DataLayer,
            as: 'dataLayer',
          }),
          expect.objectContaining({
            model: MapModel,
          }),
        ])
      );
    }
  });

  it('should return null if processPlotDependencies returns null', async () => {
    const mockDataLayer = {
      id: mockDataLayerId,
      name: 'Test DataLayer',
    };

    const mockPlot = {
      id: mockPlotId,
      name: 'Test Plot',
    };

    const mockPlotWithRelations = {
      toJSON: vi.fn().mockReturnValue({
        id: mockPlotId,
        name: 'Test Plot',
        plot_type: 'scatter',
        created_at: mockNow,
        updated_at: mockNow,
        data_layer_id: mockDataLayerId,
      }),
    };

    vi.mocked(DataLayer.findByPk).mockResolvedValue(mockDataLayer as any);
    vi.mocked(Plot.findOne).mockResolvedValue(mockPlot as any);
    vi.mocked(Plot.findByPk).mockResolvedValue(mockPlotWithRelations as any);
    vi.mocked(fetchMapsByPlots).mockResolvedValue([]);
    vi.mocked(processPlotDependencies).mockReturnValue(
      null as unknown as IPlotDependenciesResponse
    );

    const result = await analyzePlotDependencies(mockDataLayerId, mockPlotId);

    expect(result).toBeNull();
  });
});
