// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Map } from '../../../../src/models/map.model';
import {
  analyzeMapDependencies,
  cascadeDeleteMap,
} from '../../../../src/services/deleteDependencies/deleteMap.service';
import {
  DeleteActions,
  IMapDependenciesResponse,
} from '../../../../src/types/deleteDependencies.types';

vi.mock('../../../../src/models/map.model', () => ({
  Map: {
    findByPk: vi.fn(),
  },
}));

vi.mock(
  '../../../../src/services/deleteDependencies/deleteDependencies.service',
  () => ({
    processDeleteMapDependencies: vi.fn(),
  })
);

describe('deleteMap.service - analyzeMapDependencies', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return dependencies with REMOVE action when map has no dependencies', async () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const now = new Date();

    const mockMap = {
      toJSON: vi.fn().mockReturnValue({
        id: mapId,
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: now,
        updated_at: now,
        Reports: [],
        Plots: [],
        Municipalities: [],
      }),
    } as any;

    vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

    const result = await analyzeMapDependencies(mapId);

    expect(Map.findByPk).toHaveBeenCalledWith(mapId, {
      attributes: ['id', 'name', 'style_url', 'created_at', 'updated_at'],
      include: expect.any(Array),
    });
    expect(result).toEqual({
      Map: {
        id: mapId,
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: now,
        updated_at: now,
        actions: DeleteActions.REMOVE,
      },
    } as IMapDependenciesResponse);
  });

  it('should return dependencies with REMOVE action when map has report dependencies', async () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const now = new Date();

    const mockMap = {
      toJSON: vi.fn().mockReturnValue({
        id: mapId,
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: now,
        updated_at: now,
        Reports: [
          {
            id: 'report-1',
            name: 'Report 1',
            layers: [],
            plots: [],
            created_at: now,
            updated_at: now,
          },
        ],
        Plots: [],
        Municipalities: [],
      }),
    } as any;

    vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

    const result = await analyzeMapDependencies(mapId);

    expect(result).toEqual({
      Map: {
        id: mapId,
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: now,
        updated_at: now,
        Reports: [
          {
            id: 'report-1',
            name: 'Report 1',
            layers: [],
            plots: [],
            created_at: now,
            updated_at: now,
            actions: DeleteActions.REMOVE,
          },
        ],
        actions: DeleteActions.REMOVE,
      },
    } as IMapDependenciesResponse);
  });

  it('should return dependencies with DISASSOCIATE action when map has plot dependencies', async () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const now = new Date();

    const mockMap = {
      toJSON: vi.fn().mockReturnValue({
        id: mapId,
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: now,
        updated_at: now,
        Reports: [],
        Plots: [
          {
            id: 'plot-1',
            name: 'Plot 1',
            plot_type: 'SCATTER',
            created_at: now,
            updated_at: now,
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
        Municipalities: [],
      }),
    } as any;

    vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

    const result = await analyzeMapDependencies(mapId);

    expect(result).toEqual({
      Map: {
        id: mapId,
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: now,
        updated_at: now,
        Plots: [
          {
            id: 'plot-1',
            name: 'Plot 1',
            plot_type: 'SCATTER',
            created_at: now,
            updated_at: now,
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
        actions: DeleteActions.DISASSOCIATE,
      },
    } as IMapDependenciesResponse);
  });

  it('should return dependencies with DISASSOCIATE action when map has municipality dependencies', async () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const now = new Date();

    const mockMap = {
      toJSON: vi.fn().mockReturnValue({
        id: mapId,
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: now,
        updated_at: now,
        Reports: [],
        Plots: [],
        Municipalities: [
          {
            id: 'municipality-1',
            name: 'Municipality 1',
            created_at: now,
            updated_at: now,
          },
        ],
      }),
    } as any;

    vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

    const result = await analyzeMapDependencies(mapId);

    expect(result).toEqual({
      Map: {
        id: mapId,
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: now,
        updated_at: now,
        Municipalities: [
          {
            id: 'municipality-1',
            name: 'Municipality 1',
            created_at: now,
            updated_at: now,
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
        actions: DeleteActions.DISASSOCIATE,
      },
    } as IMapDependenciesResponse);
  });

  it('should return dependencies with REMOVE action when map has multiple types of dependencies (with Reports)', async () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const now = new Date();

    const mockMap = {
      toJSON: vi.fn().mockReturnValue({
        id: mapId,
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: now,
        updated_at: now,
        Reports: [
          {
            id: 'report-1',
            name: 'Report 1',
            layers: [],
            plots: [],
            created_at: now,
            updated_at: now,
          },
        ],
        Plots: [
          {
            id: 'plot-1',
            name: 'Plot 1',
            plot_type: 'SCATTER',
            created_at: now,
            updated_at: now,
          },
        ],
        Municipalities: [
          {
            id: 'municipality-1',
            name: 'Municipality 1',
            created_at: now,
            updated_at: now,
          },
        ],
      }),
    } as any;

    vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

    const result = await analyzeMapDependencies(mapId);

    expect(result?.Map.actions).toBe(DeleteActions.REMOVE);
    expect(result?.Map.Reports).toHaveLength(1);
    expect(result?.Map.Plots).toHaveLength(1);
    expect(result?.Map.Municipalities).toHaveLength(1);
  });

  it('should throw error if mapId is missing', async () => {
    await expect(analyzeMapDependencies('')).rejects.toThrow(
      'mapId is required'
    );
    expect(Map.findByPk).not.toHaveBeenCalled();
  });

  it('should return null if map is not found', async () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';

    vi.mocked(Map.findByPk).mockResolvedValue(null);

    const result = await analyzeMapDependencies(mapId);

    expect(result).toBeNull();
    expect(Map.findByPk).toHaveBeenCalledWith(mapId, {
      attributes: ['id', 'name', 'style_url', 'created_at', 'updated_at'],
      include: expect.any(Array),
    });
  });

  it('should throw error from Map.findByPk if it fails', async () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';

    vi.mocked(Map.findByPk).mockRejectedValue(new Error('Database error'));

    await expect(analyzeMapDependencies(mapId)).rejects.toThrow(
      'Database error'
    );
  });

  it('should handle empty Reports, Plots, and Municipalities arrays correctly', async () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const now = new Date();

    const mockMap = {
      toJSON: vi.fn().mockReturnValue({
        id: mapId,
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: now,
        updated_at: now,
        Reports: undefined,
        Plots: undefined,
        Municipalities: undefined,
      }),
    } as any;

    vi.mocked(Map.findByPk).mockResolvedValue(mockMap);

    const result = await analyzeMapDependencies(mapId);

    expect(result?.Map.actions).toBe(DeleteActions.REMOVE);
    expect(Map.findByPk).toHaveBeenCalled();
  });
});

describe('deleteMap.service - cascadeDeleteMap', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should call processDeleteMapDependencies with correct parameters', async () => {
    const userId = 'user-123';
    const mockTransaction = {};
    const now = new Date();

    const mapWithDependencies: IMapDependenciesResponse = {
      Map: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: now,
        updated_at: now,
        Reports: [
          {
            id: 'report-1',
            name: 'Report 1',
            layers: [],
            plots: [],
            created_at: now,
            updated_at: now,
            actions: DeleteActions.REMOVE,
          },
        ],
        Plots: [],
        Municipalities: [],
        actions: DeleteActions.REMOVE,
      },
    };

    const { processDeleteMapDependencies } = await import(
      '../../../../src/services/deleteDependencies/deleteDependencies.service'
    );

    await cascadeDeleteMap(mapWithDependencies, userId, mockTransaction);

    expect(processDeleteMapDependencies).toHaveBeenCalledWith(
      mapWithDependencies.Map,
      userId,
      mockTransaction
    );
  });

  it('should handle cascade delete with multiple dependencies', async () => {
    const userId = 'user-456';
    const mockTransaction = { id: 'transaction-123' };
    const now = new Date();

    const mapWithDependencies: IMapDependenciesResponse = {
      Map: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Complex Map',
        style_url: 'http://example.com/style.json',
        created_at: now,
        updated_at: now,
        Reports: [
          {
            id: 'report-1',
            name: 'Report 1',
            layers: [],
            plots: [],
            created_at: now,
            updated_at: now,
            actions: DeleteActions.REMOVE,
          },
          {
            id: 'report-2',
            name: 'Report 2',
            layers: [],
            plots: [],
            created_at: now,
            updated_at: now,
            actions: DeleteActions.REMOVE,
          },
        ],
        Plots: [
          {
            id: 'plot-1',
            name: 'Plot 1',
            plot_type: 'SCATTER',
            created_at: now,
            updated_at: now,
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
        Municipalities: [
          {
            id: 'municipality-1',
            name: 'Municipality 1',
            created_at: now,
            updated_at: now,
            actions: DeleteActions.DISASSOCIATE,
          },
        ],
        actions: DeleteActions.REMOVE,
      },
    };

    const { processDeleteMapDependencies } = await import(
      '../../../../src/services/deleteDependencies/deleteDependencies.service'
    );

    await cascadeDeleteMap(mapWithDependencies, userId, mockTransaction);

    expect(processDeleteMapDependencies).toHaveBeenCalledWith(
      mapWithDependencies.Map,
      userId,
      mockTransaction
    );
    expect(processDeleteMapDependencies).toHaveBeenCalledOnce();
  });

  it('should handle cascade delete with no dependencies', async () => {
    const userId = 'user-789';
    const mockTransaction = {};
    const now = new Date();

    const mapWithDependencies: IMapDependenciesResponse = {
      Map: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Simple Map',
        style_url: 'http://example.com/style.json',
        created_at: now,
        updated_at: now,
        Reports: [],
        Plots: [],
        Municipalities: [],
        actions: DeleteActions.REMOVE,
      },
    };

    const { processDeleteMapDependencies } = await import(
      '../../../../src/services/deleteDependencies/deleteDependencies.service'
    );

    await cascadeDeleteMap(mapWithDependencies, userId, mockTransaction);

    expect(processDeleteMapDependencies).toHaveBeenCalledWith(
      mapWithDependencies.Map,
      userId,
      mockTransaction
    );
  });

  it('should throw error if processDeleteMapDependencies fails', async () => {
    const userId = 'user-123';
    const mockTransaction = {};
    const now = new Date();

    const mapWithDependencies: IMapDependenciesResponse = {
      Map: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: now,
        updated_at: now,
        Reports: [
          {
            id: 'report-1',
            name: 'Report 1',
            layers: [],
            plots: [],
            created_at: now,
            updated_at: now,
            actions: DeleteActions.REMOVE,
          },
        ],
        Plots: [],
        Municipalities: [],
        actions: DeleteActions.REMOVE,
      },
    };

    const { processDeleteMapDependencies } = await import(
      '../../../../src/services/deleteDependencies/deleteDependencies.service'
    );

    vi.mocked(processDeleteMapDependencies).mockRejectedValue(
      new Error('Delete failed')
    );

    await expect(
      cascadeDeleteMap(mapWithDependencies, userId, mockTransaction)
    ).rejects.toThrow('Delete failed');

    expect(processDeleteMapDependencies).toHaveBeenCalledWith(
      mapWithDependencies.Map,
      userId,
      mockTransaction
    );
  });
});
