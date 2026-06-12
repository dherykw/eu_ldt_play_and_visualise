// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { MapLayer, MapPlot } from '../../../../../src/models/maps.model';
import { useDependencyCheck } from '../../../../../src/pages/Maps/hooks/useDependencyCheck';
import { IApiService } from '../../../../../src/services/api/IApiService';
import {
  IMapLayerDependencies,
  IMapPlotDependencies,
} from '../../../../../src/types/dependencies.types';

describe('useDependencyCheck', () => {
  let mockApiService: jest.Mocked<IApiService>;
  let mockOnConfirmDeleteLayer: jest.Mock;
  let mockOnConfirmDeletePlot: jest.Mock;
  const mockMapId = 'test-map-id';

  beforeEach(() => {
    mockApiService = {
      request: jest.fn(),
    } as unknown as jest.Mocked<IApiService>;

    mockOnConfirmDeleteLayer = jest.fn();
    mockOnConfirmDeletePlot = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const renderUseDependencyCheck = (mapId?: string) => {
    return renderHook(() =>
      useDependencyCheck({
        mapId: mapId === undefined ? mockMapId : mapId || undefined,
        apiService: mockApiService,
        onConfirmDeleteLayer: mockOnConfirmDeleteLayer,
        onConfirmDeletePlot: mockOnConfirmDeletePlot,
      }),
    );
  };

  describe('Initial State', () => {
    it('should initialize with no item to delete', () => {
      const { result } = renderUseDependencyCheck();

      expect(result.current.itemToDelete).toBeNull();
      expect(result.current.isCheckingDependencies).toBe(false);
    });

    it('should provide all necessary functions', () => {
      const { result } = renderUseDependencyCheck();

      expect(typeof result.current.checkAndDeleteLayer).toBe('function');
      expect(typeof result.current.checkAndDeletePlot).toBe('function');
      expect(typeof result.current.confirmDelete).toBe('function');
      expect(typeof result.current.cancelDelete).toBe('function');
    });
  });

  describe('checkAndDeleteLayer', () => {
    const mockLayer: MapLayer = {
      id: 'layer-internal-id',
      layerId: 'layer-1',
      configuration: {
        key: 'test-key',
        name: 'Test Layer',
        visibility: true,
        type: 'circle',
        opacity: 1,
        beforeKey: null,
        interactive: false,
        height: 0,
        unit: 'm',
        color: '#000000',
      },
    };

    it('should check layer with dependencies', async () => {
      const mockDependencies: IMapLayerDependencies = {
        hasDependencies: true,
        dependencies: {
          Layer: {
            key: 'test-key',
            datalayer_id: 'datalayer-1',
            configuration: {
              key: 'test-key',
            },
            actions: 'read',
            Map: {
              id: 'map-1',
              name: 'Test Map',
              actions: 'read',
              created_at: '2025-01-01',
              updated_at: '2025-01-01',
            },
          },
        },
      };

      mockApiService.request.mockResolvedValue({
        hasDependencies: true,
        dependencies: mockDependencies,
      });

      const { result } = renderUseDependencyCheck();

      await act(async () => {
        await result.current.checkAndDeleteLayer(mockLayer);
      });

      await waitFor(() => {
        expect(result.current.isCheckingDependencies).toBe(false);
      });

      expect(mockApiService.request).toHaveBeenCalledWith(
        `maps/${mockMapId}/check-layer-dependencies/${mockLayer.layerId}`,
        'GET',
      );

      expect(result.current.itemToDelete).toEqual({
        type: 'layer',
        item: mockLayer,
        hasDependencies: true,
        dependencies: mockDependencies,
      });
    });

    it('should check layer without dependencies', async () => {
      mockApiService.request.mockResolvedValue({
        hasDependencies: false,
        dependencies: null,
      });

      const { result } = renderUseDependencyCheck();

      await act(async () => {
        await result.current.checkAndDeleteLayer(mockLayer);
      });

      await waitFor(() => {
        expect(result.current.isCheckingDependencies).toBe(false);
      });

      expect(result.current.itemToDelete).toEqual({
        type: 'layer',
        item: mockLayer,
        hasDependencies: false,
        dependencies: null,
      });
    });

    it('should handle API error when checking layer', async () => {
      mockApiService.request.mockRejectedValue(new Error('API Error'));

      const { result } = renderUseDependencyCheck();

      await act(async () => {
        await result.current.checkAndDeleteLayer(mockLayer);
      });

      await waitFor(() => {
        expect(result.current.isCheckingDependencies).toBe(false);
      });

      expect(result.current.itemToDelete).toEqual({
        type: 'layer',
        item: mockLayer,
      });
    });

    it('should not check layer when mapId is undefined', async () => {
      const { result } = renderUseDependencyCheck('');

      await act(async () => {
        await result.current.checkAndDeleteLayer(mockLayer);
      });

      expect(mockApiService.request).not.toHaveBeenCalled();
      expect(result.current.itemToDelete).toEqual({
        type: 'layer',
        item: mockLayer,
        hasDependencies: false,
        dependencies: null,
      });
    });

    it('should set checking state during API call', async () => {
      let resolvePromise:
        | ((value: { hasDependencies: boolean; dependencies: null }) => void)
        | undefined;
      const promise = new Promise<{ hasDependencies: boolean; dependencies: null }>((resolve) => {
        resolvePromise = resolve;
      });

      mockApiService.request.mockReturnValue(
        promise as Promise<{
          hasDependencies: boolean;
          dependencies: IMapLayerDependencies | null;
        }>,
      );

      const { result } = renderUseDependencyCheck();

      act(() => {
        result.current.checkAndDeleteLayer(mockLayer);
      });

      expect(result.current.isCheckingDependencies).toBe(true);

      await act(async () => {
        resolvePromise?.({
          hasDependencies: false,
          dependencies: null,
        });
        await promise;
      });

      expect(result.current.isCheckingDependencies).toBe(false);
    });
  });

  describe('checkAndDeletePlot', () => {
    const mockPlot: MapPlot = {
      id: 'plot-1',
      configuration: {
        key: 'test-plot-key',
        name: 'Test Plot',
        visibility: true,
        dataLayerId: 'datasource-1',
      },
    };

    it('should check plot with dependencies', async () => {
      const mockDependencies: IMapPlotDependencies = {
        hasDependencies: true,
        dependencies: {
          Plot: {
            id: 'plot-1',
            name: 'Test Plot',
            plotType: 'bar',
            dataLayerId: 'datasource-1',
            created_at: '2025-01-01',
            updated_at: '2025-01-01',
            actions: 'read',
            Map: {
              id: 'map-1',
              name: 'Test Map',
              actions: 'read',
              created_at: '2025-01-01',
              updated_at: '2025-01-01',
            },
          },
        },
      };

      mockApiService.request.mockResolvedValue({
        hasDependencies: true,
        dependencies: mockDependencies,
      });

      const { result } = renderUseDependencyCheck();

      await act(async () => {
        await result.current.checkAndDeletePlot(mockPlot);
      });

      await waitFor(() => {
        expect(result.current.isCheckingDependencies).toBe(false);
      });

      expect(mockApiService.request).toHaveBeenCalledWith(
        `maps/${mockMapId}/check-plot-dependencies/${mockPlot.id}`,
        'GET',
      );

      expect(result.current.itemToDelete).toEqual({
        type: 'plot',
        item: mockPlot,
        hasDependencies: true,
        dependencies: mockDependencies,
      });
    });

    it('should check plot without dependencies', async () => {
      mockApiService.request.mockResolvedValue({
        hasDependencies: false,
        dependencies: null,
      });

      const { result } = renderUseDependencyCheck();

      await act(async () => {
        await result.current.checkAndDeletePlot(mockPlot);
      });

      await waitFor(() => {
        expect(result.current.isCheckingDependencies).toBe(false);
      });

      expect(result.current.itemToDelete).toEqual({
        type: 'plot',
        item: mockPlot,
        hasDependencies: false,
        dependencies: null,
      });
    });

    it('should handle API error when checking plot', async () => {
      mockApiService.request.mockRejectedValue(new Error('API Error'));

      const { result } = renderUseDependencyCheck();

      await act(async () => {
        await result.current.checkAndDeletePlot(mockPlot);
      });

      await waitFor(() => {
        expect(result.current.isCheckingDependencies).toBe(false);
      });

      expect(result.current.itemToDelete).toEqual({
        type: 'plot',
        item: mockPlot,
      });
    });

    it('should not check plot when mapId is undefined', async () => {
      const { result } = renderUseDependencyCheck('');

      await act(async () => {
        await result.current.checkAndDeletePlot(mockPlot);
      });

      expect(mockApiService.request).not.toHaveBeenCalled();
      expect(result.current.itemToDelete).toEqual({
        type: 'plot',
        item: mockPlot,
        hasDependencies: false,
        dependencies: null,
      });
    });

    it('should set checking state during API call', async () => {
      let resolvePromise:
        | ((value: { hasDependencies: boolean; dependencies: null }) => void)
        | undefined;
      const promise = new Promise<{ hasDependencies: boolean; dependencies: null }>((resolve) => {
        resolvePromise = resolve;
      });

      mockApiService.request.mockReturnValue(
        promise as Promise<{ hasDependencies: boolean; dependencies: IMapPlotDependencies | null }>,
      );

      const { result } = renderUseDependencyCheck();

      act(() => {
        result.current.checkAndDeletePlot(mockPlot);
      });

      expect(result.current.isCheckingDependencies).toBe(true);

      await act(async () => {
        resolvePromise?.({
          hasDependencies: false,
          dependencies: null,
        });
        await promise;
      });

      expect(result.current.isCheckingDependencies).toBe(false);
    });
  });

  describe('confirmDelete', () => {
    const mockLayer: MapLayer = {
      id: 'layer-internal-id',
      layerId: 'layer-1',
      configuration: {
        key: 'test-key',
        name: 'Test Layer',
        visibility: true,
        type: 'circle',
        opacity: 1,
        beforeKey: null,
        interactive: false,
        height: 0,
        unit: 'm',
        color: '#000000',
      },
    };

    const mockPlot: MapPlot = {
      id: 'plot-1',
      configuration: {
        key: 'test-plot-key',
        name: 'Test Plot',
        visibility: true,
        dataLayerId: 'datasource-1',
      },
    };

    it('should confirm layer deletion', async () => {
      mockApiService.request.mockResolvedValue({
        hasDependencies: false,
        dependencies: null,
      });

      const { result } = renderUseDependencyCheck();

      await act(async () => {
        await result.current.checkAndDeleteLayer(mockLayer);
      });

      act(() => {
        result.current.confirmDelete();
      });

      expect(mockOnConfirmDeleteLayer).toHaveBeenCalledWith(mockLayer);
      expect(mockOnConfirmDeletePlot).not.toHaveBeenCalled();
      expect(result.current.itemToDelete).toBeNull();
    });

    it('should confirm plot deletion', async () => {
      mockApiService.request.mockResolvedValue({
        hasDependencies: false,
        dependencies: null,
      });

      const { result } = renderUseDependencyCheck();

      await act(async () => {
        await result.current.checkAndDeletePlot(mockPlot);
      });

      act(() => {
        result.current.confirmDelete();
      });

      expect(mockOnConfirmDeletePlot).toHaveBeenCalledWith(mockPlot);
      expect(mockOnConfirmDeleteLayer).not.toHaveBeenCalled();
      expect(result.current.itemToDelete).toBeNull();
    });

    it('should do nothing when no item to delete', () => {
      const { result } = renderUseDependencyCheck();

      act(() => {
        result.current.confirmDelete();
      });

      expect(mockOnConfirmDeleteLayer).not.toHaveBeenCalled();
      expect(mockOnConfirmDeletePlot).not.toHaveBeenCalled();
      expect(result.current.itemToDelete).toBeNull();
    });
  });

  describe('cancelDelete', () => {
    const mockLayer: MapLayer = {
      id: 'layer-internal-id',
      layerId: 'layer-1',
      configuration: {
        key: 'test-key',
        name: 'Test Layer',
        visibility: true,
        type: 'circle',
        opacity: 1,
        beforeKey: null,
        interactive: false,
        height: 0,
        unit: 'm',
        color: '#000000',
      },
    };

    it('should clear item to delete', async () => {
      mockApiService.request.mockResolvedValue({
        hasDependencies: false,
        dependencies: null,
      });

      const { result } = renderUseDependencyCheck();

      await act(async () => {
        await result.current.checkAndDeleteLayer(mockLayer);
      });

      expect(result.current.itemToDelete).not.toBeNull();

      act(() => {
        result.current.cancelDelete();
      });

      expect(result.current.itemToDelete).toBeNull();
      expect(mockOnConfirmDeleteLayer).not.toHaveBeenCalled();
      expect(mockOnConfirmDeletePlot).not.toHaveBeenCalled();
    });

    it('should do nothing when no item to delete', () => {
      const { result } = renderUseDependencyCheck();

      act(() => {
        result.current.cancelDelete();
      });

      expect(result.current.itemToDelete).toBeNull();
    });
  });
});
