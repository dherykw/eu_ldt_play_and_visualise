// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { useMapExport, UseMapExportParams } from '../../hooks/useMapExport';
import { MapLayer } from '../../models/maps.model';
import { CustomError, IApiService } from '../../services/api/IApiService';
import { DATA_TYPE, IMAGE_TYPE, RATIO_TYPE, RESOLUTION_TYPE } from '../../utils/mapsExportConst';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('useMapExport', () => {
  let mockApiService: jest.Mocked<IApiService>;
  let mockGetVisibleLayers: jest.Mock;
  const mockMapId = 'test-map-id';

  const originalInnerWidth = window.innerWidth;
  const originalInnerHeight = window.innerHeight;

  beforeEach(() => {
    mockApiService = {
      request: jest.fn(),
    } as unknown as jest.Mocked<IApiService>;

    mockGetVisibleLayers = jest.fn();

    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1920,
    });
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: 1080,
    });

    global.URL.createObjectURL = jest.fn(() => 'blob:mock-url');
    global.URL.revokeObjectURL = jest.fn();

    const mockLink = document.createElement('a');
    mockLink.click = jest.fn();
    mockLink.remove = jest.fn();
    mockLink.setAttribute = jest.fn();
    jest.spyOn(document, 'createElement').mockReturnValue(mockLink);
    jest.spyOn(document, 'createDocumentFragment').mockReturnValue({
      appendChild: jest.fn(),
    } as unknown as DocumentFragment);
  });

  afterEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: originalInnerWidth,
    });
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: originalInnerHeight,
    });
  });

  const renderUseMapExport = (params?: Partial<UseMapExportParams>) => {
    return renderHook(() =>
      useMapExport({
        mapId: mockMapId,
        apiService: mockApiService,
        getVisibleLayers: mockGetVisibleLayers,
        selectedExecutions: {},
        ...params,
      }),
    );
  };

  describe('Initial State', () => {
    it('should initialize with default values', () => {
      mockGetVisibleLayers.mockReturnValue([]);
      const { result } = renderUseMapExport();

      expect(result.current.isExporting).toBe(false);
      expect(result.current.exportError).toBeNull();
      expect(result.current.isExportModalOpen).toBe(false);
      expect(result.current.onlyLayers).toEqual([]);
    });

    it('should provide all necessary functions', () => {
      mockGetVisibleLayers.mockReturnValue([]);
      const { result } = renderUseMapExport();

      expect(typeof result.current.handleExportSubmit).toBe('function');
      expect(typeof result.current.openExportModal).toBe('function');
      expect(typeof result.current.closeExportModal).toBe('function');
      expect(typeof result.current.clearError).toBe('function');
    });

    it('should return only visible layers in onlyLayers', () => {
      const mockLayers: MapLayer[] = [
        {
          layerId: 'layer-1',
          configuration: { visibility: true },
        } as MapLayer,
        {
          layerId: 'layer-2',
          configuration: { visibility: false },
        } as MapLayer,
        {
          layerId: 'layer-3',
          configuration: { visibility: true },
        } as MapLayer,
      ];
      mockGetVisibleLayers.mockReturnValue(mockLayers);

      const { result } = renderUseMapExport();

      expect(result.current.onlyLayers).toEqual(['layer-1', 'layer-3']);
    });

    it('should include batchExecutionId from layer configuration when present', () => {
      const mockLayers: MapLayer[] = [
        {
          id: 'layer-id-1',
          layerId: 'data-layer-1',
          configuration: { visibility: true, batchExecutionId: 'batch-123' },
        } as MapLayer,
        {
          id: 'layer-id-2',
          layerId: 'data-layer-2',
          configuration: { visibility: true },
        } as MapLayer,
      ];
      mockGetVisibleLayers.mockReturnValue(mockLayers);

      const { result } = renderUseMapExport();

      expect(result.current.onlyLayers).toEqual(['data-layer-1::batch-123', 'data-layer-2']);
    });

    it('should use selectedExecutions batchId over layer configuration when provided', () => {
      const mockLayers: MapLayer[] = [
        {
          id: 'layer-id-1',
          layerId: 'data-layer-1',
          configuration: { visibility: true, batchExecutionId: 'batch-old' },
        } as MapLayer,
        {
          id: 'layer-id-2',
          layerId: 'data-layer-2',
          configuration: { visibility: true, batchExecutionId: 'batch-456' },
        } as MapLayer,
      ];
      mockGetVisibleLayers.mockReturnValue(mockLayers);

      const { result } = renderUseMapExport({
        selectedExecutions: { 'layer-id-1': 'batch-new' },
      });

      expect(result.current.onlyLayers).toEqual([
        'data-layer-1::batch-new',
        'data-layer-2::batch-456',
      ]);
    });

    it('should use selectedExecutions for multiple layers simultaneously', () => {
      const mockLayers: MapLayer[] = [
        {
          id: 'layer-id-1',
          layerId: 'data-layer-1',
          configuration: { visibility: true, batchExecutionId: 'batch-old-1' },
        } as MapLayer,
        {
          id: 'layer-id-2',
          layerId: 'data-layer-2',
          configuration: { visibility: true, batchExecutionId: 'batch-old-2' },
        } as MapLayer,
        {
          id: 'layer-id-3',
          layerId: 'data-layer-3',
          configuration: { visibility: true },
        } as MapLayer,
      ];
      mockGetVisibleLayers.mockReturnValue(mockLayers);

      const { result } = renderUseMapExport({
        selectedExecutions: { 'layer-id-1': 'exec-new-1', 'layer-id-2': 'exec-new-2' },
      });

      expect(result.current.onlyLayers).toEqual([
        'data-layer-1::exec-new-1',
        'data-layer-2::exec-new-2',
        'data-layer-3',
      ]);
    });
  });

  describe('Modal Control', () => {
    it('should open the export modal', () => {
      mockGetVisibleLayers.mockReturnValue([]);
      const { result } = renderUseMapExport();

      act(() => {
        result.current.openExportModal();
      });

      expect(result.current.isExportModalOpen).toBe(true);
    });

    it('should close the export modal', () => {
      mockGetVisibleLayers.mockReturnValue([]);
      const { result } = renderUseMapExport();

      act(() => {
        result.current.openExportModal();
      });
      expect(result.current.isExportModalOpen).toBe(true);

      act(() => {
        result.current.closeExportModal();
      });
      expect(result.current.isExportModalOpen).toBe(false);
    });
  });

  describe('Error Management', () => {
    it('should clear error when clearError is called', async () => {
      mockGetVisibleLayers.mockReturnValue([]);
      const mockBlob = new Blob(['test'], { type: 'application/json' });
      mockApiService.request.mockResolvedValue(mockBlob);

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: DATA_TYPE.GEOJSON,
        });
      });

      act(() => {
        result.current.clearError();
      });

      expect(result.current.exportError).toBeNull();
    });
  });

  describe('GeoJSON Export', () => {
    const mockLayers: MapLayer[] = [
      {
        layerId: 'layer-1',
        configuration: { visibility: true },
      } as MapLayer,
      {
        layerId: 'layer-2',
        configuration: { visibility: false },
      } as MapLayer,
      {
        layerId: 'layer-3',
        configuration: { visibility: true },
      } as MapLayer,
    ];

    beforeEach(() => {
      mockGetVisibleLayers.mockReturnValue(mockLayers);
    });

    it('should export correctly in GeoJSON format', async () => {
      const mockBlob = new Blob(['{"type":"FeatureCollection"}'], {
        type: 'application/json',
      });
      mockApiService.request.mockResolvedValue(mockBlob);

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: DATA_TYPE.GEOJSON,
        });
      });

      expect(mockApiService.request).toHaveBeenCalledWith(
        '/maps/test-map-id/data?layers=["layer-1","layer-3"]',
        'GET',
        {
          responseFormat: 'blob',
        },
      );

      expect(result.current.isExporting).toBe(false);
      expect(result.current.exportError).toBeNull();
      expect(result.current.isExportModalOpen).toBe(false);
    });

    it('should filter only visible layers for GeoJSON export', async () => {
      const mockBlob = new Blob(['{"type":"FeatureCollection"}'], {
        type: 'application/json',
      });
      mockApiService.request.mockResolvedValue(mockBlob);

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: DATA_TYPE.GEOJSON,
        });
      });

      expect(mockGetVisibleLayers).toHaveBeenCalled();
    });

    it('should handle error when file type is not JSON', async () => {
      const mockBlob = new Blob(['not json'], { type: 'text/html' });
      mockApiService.request.mockResolvedValue(mockBlob);

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: DATA_TYPE.GEOJSON,
        });
      });

      await waitFor(() => {
        expect(result.current.exportError).toBeInstanceOf(CustomError);
        expect(result.current.exportError?.code).toBe('EXPORT_ERROR');
      });
    });
  });

  describe('Image Export', () => {
    const mockLayers: MapLayer[] = [
      {
        layerId: 'layer-1',
        configuration: { visibility: true },
      } as MapLayer,
    ];

    beforeEach(() => {
      mockGetVisibleLayers.mockReturnValue(mockLayers);
    });

    it('should export correctly in PNG format', async () => {
      const mockBlob = new Blob(['image data'], { type: 'image/png' });
      mockApiService.request.mockResolvedValue(mockBlob);

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: IMAGE_TYPE.PNG,
          ratio: RATIO_TYPE.ORIGINAL,
          resolution: RESOLUTION_TYPE.ONEX,
          addLegend: false,
        });
      });

      expect(mockApiService.request).toHaveBeenCalled();
      const callArgs = mockApiService.request.mock.calls[0];
      expect(callArgs[0]).toContain('/maps/test-map-id/image?exportData=');
      expect(result.current.isExporting).toBe(false);
      expect(result.current.exportError).toBeNull();
    });

    it('should use custom dimensions when provided', async () => {
      const mockBlob = new Blob(['image data'], { type: 'image/png' });
      mockApiService.request.mockResolvedValue(mockBlob);

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: IMAGE_TYPE.PNG,
          width: 800,
          height: 600,
          addLegend: true,
        });
      });

      const callArgs = mockApiService.request.mock.calls[0];
      const url = callArgs[0];
      const exportDataParam = new URLSearchParams(url.split('?')[1]).get('exportData');
      const exportData = JSON.parse(exportDataParam!);

      expect(exportData.width).toBe(800);
      expect(exportData.height).toBe(600);
      expect(exportData.legend).toBe(true);
    });

    it('should apply resolution multiplier correctly', async () => {
      const mockBlob = new Blob(['image data'], { type: 'image/png' });
      mockApiService.request.mockResolvedValue(mockBlob);

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: IMAGE_TYPE.PNG,
          width: 100,
          height: 100,
          resolution: RESOLUTION_TYPE.TWOX,
          addLegend: false,
        });
      });

      const callArgs = mockApiService.request.mock.calls[0];
      const url = callArgs[0];
      const exportDataParam = new URLSearchParams(url.split('?')[1]).get('exportData');
      const exportData = JSON.parse(exportDataParam!);

      expect(exportData.width).toBe(200);
      expect(exportData.height).toBe(200);
    });

    it('should use default ratio when ratio is not provided', async () => {
      const mockBlob = new Blob(['image data'], { type: 'image/png' });
      mockApiService.request.mockResolvedValue(mockBlob);

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: IMAGE_TYPE.PNG,
          addLegend: false,
        });
      });

      const callArgs = mockApiService.request.mock.calls[0];
      const url = callArgs[0];
      const exportDataParam = new URLSearchParams(url.split('?')[1]).get('exportData');
      const exportData = JSON.parse(exportDataParam!);

      expect(exportData.width).toBe(1920);
      expect(exportData.height).toBe(1080);
      expect(result.current.isExporting).toBe(false);
      expect(result.current.exportError).toBeNull();
    });

    it('should handle error when file type is not image', async () => {
      const mockBlob = new Blob(['not an image'], { type: 'text/html' });
      mockApiService.request.mockResolvedValue(mockBlob);

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: IMAGE_TYPE.PNG,
          ratio: RATIO_TYPE.ORIGINAL,
          resolution: RESOLUTION_TYPE.ONEX,
          addLegend: false,
        });
      });

      await waitFor(() => {
        expect(result.current.exportError).toBeInstanceOf(CustomError);
        expect(result.current.exportError?.code).toBe('EXPORT_ERROR');
      });
    });
  });

  describe('File Download', () => {
    const mockLayers: MapLayer[] = [
      {
        layerId: 'layer-1',
        configuration: { visibility: true },
      } as MapLayer,
    ];

    beforeEach(() => {
      mockGetVisibleLayers.mockReturnValue(mockLayers);
    });

    it('should create and click the download link', async () => {
      const mockBlob = new Blob(['test'], { type: 'application/json' });
      mockApiService.request.mockResolvedValue(mockBlob);

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: DATA_TYPE.GEOJSON,
        });
      });

      expect(global.URL.createObjectURL).toHaveBeenCalledWith(mockBlob);
      expect(document.createElement).toHaveBeenCalledWith('a');

      const mockLink = (document.createElement as jest.Mock).mock.results[0].value;
      expect(mockLink.click).toHaveBeenCalled();
      expect(mockLink.remove).toHaveBeenCalled();
      expect(global.URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    });

    it('should set correct filename for GeoJSON', async () => {
      const mockBlob = new Blob(['test'], { type: 'application/json' });
      mockApiService.request.mockResolvedValue(mockBlob);

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: DATA_TYPE.GEOJSON,
        });
      });

      const mockLink = (document.createElement as jest.Mock).mock.results[0].value;
      expect(mockLink.setAttribute).toHaveBeenCalledWith('download', 'data.json');
    });

    it('should set correct filename for PNG', async () => {
      const mockBlob = new Blob(['test'], { type: 'image/png' });
      mockApiService.request.mockResolvedValue(mockBlob);

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: IMAGE_TYPE.PNG,
          ratio: RATIO_TYPE.ORIGINAL,
          resolution: RESOLUTION_TYPE.ONEX,
          addLegend: false,
        });
      });

      const mockLink = (document.createElement as jest.Mock).mock.results[0].value;
      expect(mockLink.setAttribute).toHaveBeenCalledWith('download', 'map-export.png');
    });
  });

  describe('API Error Handling', () => {
    const mockLayers: MapLayer[] = [
      {
        layerId: 'layer-1',
        configuration: { visibility: true },
      } as MapLayer,
    ];

    beforeEach(() => {
      mockGetVisibleLayers.mockReturnValue(mockLayers);
    });

    it('should handle API errors correctly', async () => {
      const mockError = new Error('API Error');
      mockApiService.request.mockRejectedValue(mockError);

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: DATA_TYPE.GEOJSON,
        });
      });

      await waitFor(() => {
        expect(result.current.exportError).toBeInstanceOf(CustomError);
        expect(result.current.exportError?.code).toBe('EXPORT_ERROR');
        expect(result.current.isExporting).toBe(false);
      });
    });

    it('should handle unknown errors', async () => {
      mockApiService.request.mockRejectedValue('Unknown error');

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: DATA_TYPE.GEOJSON,
        });
      });

      await waitFor(() => {
        expect(result.current.exportError).toBeInstanceOf(CustomError);
        expect(result.current.exportError?.code).toBe('EXPORT_ERROR');
      });
    });

    it('should set isExporting to false after an error', async () => {
      const mockError = new Error('API Error');
      mockApiService.request.mockRejectedValue(mockError);

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: DATA_TYPE.GEOJSON,
        });
      });

      await waitFor(() => {
        expect(result.current.isExporting).toBe(false);
      });
    });
  });

  describe('Loading State', () => {
    const mockLayers: MapLayer[] = [
      {
        layerId: 'layer-1',
        configuration: { visibility: true },
      } as MapLayer,
    ];

    beforeEach(() => {
      mockGetVisibleLayers.mockReturnValue(mockLayers);
    });

    it('should set isExporting to true during export', async () => {
      let resolvePromise: (value: Blob) => void;
      const promise = new Promise<Blob>((resolve) => {
        resolvePromise = resolve;
      });

      mockApiService.request.mockReturnValue(promise);

      const { result } = renderUseMapExport();

      act(() => {
        result.current.handleExportSubmit({
          format: DATA_TYPE.GEOJSON,
        });
      });

      expect(result.current.isExporting).toBe(true);

      await act(async () => {
        resolvePromise!(new Blob(['test'], { type: 'application/json' }));
        await promise;
      });

      expect(result.current.isExporting).toBe(false);
    });

    it('should clear error when starting new export', async () => {
      mockApiService.request.mockRejectedValueOnce(new Error('First error'));

      const { result } = renderUseMapExport();

      await act(async () => {
        await result.current.handleExportSubmit({
          format: DATA_TYPE.GEOJSON,
        });
      });

      await waitFor(() => {
        expect(result.current.exportError).not.toBeNull();
      });

      const mockBlob = new Blob(['test'], { type: 'application/json' });
      mockApiService.request.mockResolvedValueOnce(mockBlob);

      await act(async () => {
        await result.current.handleExportSubmit({
          format: DATA_TYPE.GEOJSON,
        });
      });

      await waitFor(() => {
        expect(result.current.exportError).toBeNull();
      });
    });
  });

  describe('Auto Close Modal', () => {
    const mockLayers: MapLayer[] = [
      {
        layerId: 'layer-1',
        configuration: { visibility: true },
      } as MapLayer,
    ];

    beforeEach(() => {
      mockGetVisibleLayers.mockReturnValue(mockLayers);
    });

    it('should auto close modal after successful export', async () => {
      const mockBlob = new Blob(['test'], { type: 'application/json' });
      mockApiService.request.mockResolvedValue(mockBlob);

      const { result } = renderUseMapExport();

      act(() => {
        result.current.openExportModal();
      });
      expect(result.current.isExportModalOpen).toBe(true);

      await act(async () => {
        await result.current.handleExportSubmit({
          format: DATA_TYPE.GEOJSON,
        });
      });

      await waitFor(() => {
        expect(result.current.isExportModalOpen).toBe(false);
      });
    });

    it('should NOT close modal if there is an error', async () => {
      const mockError = new Error('API Error');
      mockApiService.request.mockRejectedValue(mockError);

      const { result } = renderUseMapExport();

      act(() => {
        result.current.openExportModal();
      });
      expect(result.current.isExportModalOpen).toBe(true);

      await act(async () => {
        await result.current.handleExportSubmit({
          format: DATA_TYPE.GEOJSON,
        });
      });

      await waitFor(() => {
        expect(result.current.isExportModalOpen).toBe(true);
        expect(result.current.exportError).not.toBeNull();
      });
    });
  });
});
