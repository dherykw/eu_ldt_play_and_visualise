// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act, waitFor } from '@testing-library/react';
import { usePublish, Category } from '../../../src/hooks/usePublish';
import { IApiService } from '../../../src/services/api/IApiService';
import { MapLayer } from '../../../src/models/maps.model';

describe('usePublish', () => {
  const mockApiService: Partial<IApiService> = {
    request: jest.fn(),
  };

  const mockGetVisibleLayers = jest.fn();
  const mockOnSuccess = jest.fn();

  const defaultProps = {
    resourceType: 'maps' as const,
    resourceId: 'map-123',
    apiService: mockApiService as IApiService,
    getVisibleLayers: mockGetVisibleLayers,
    onSuccess: mockOnSuccess,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetVisibleLayers.mockReturnValue([
      {
        id: '1',
        layerId: 'layer-1',
        configuration: {
          key: 'layer-1-key',
          name: 'Layer 1',
          visibility: true,
          type: 'fill',
          opacity: 1,
          beforeKey: null,
          interactive: true,
          height: 0,
          unit: 'm',
          color: '#000000',
        },
      } as MapLayer,
      {
        id: '2',
        layerId: 'layer-2',
        configuration: {
          key: 'layer-2-key',
          name: 'Layer 2',
          visibility: false,
          type: 'fill',
          opacity: 1,
          beforeKey: null,
          interactive: true,
          height: 0,
          unit: 'm',
          color: '#000000',
        },
      } as MapLayer,
    ]);
  });

  describe('initial state', () => {
    it('should initialize with correct default values', () => {
      const { result } = renderHook(() => usePublish(defaultProps));

      expect(result.current.isPublishing).toBe(false);
      expect(result.current.publishError).toBeNull();
      expect(result.current.isPublishModalOpen).toBe(false);
      expect(result.current.categories).toEqual([]);
      expect(result.current.loadingCategories).toBe(false);
    });
  });

  describe('openPublishModal', () => {
    it('should open modal and fetch categories', async () => {
      const mockCategories: Category[] = [
        {
          id: '1',
          name: 'Category 1',
          description: 'Desc 1',
          lifecycleStatus: 'active',
          isRoot: true,
          parentId: null,
        },
        {
          id: '2',
          name: 'Category 2',
          description: 'Desc 2',
          lifecycleStatus: 'active',
          isRoot: true,
          parentId: null,
        },
      ];

      (mockApiService.request as jest.Mock).mockResolvedValue(mockCategories);

      const { result } = renderHook(() => usePublish(defaultProps));

      act(() => {
        result.current.openPublishModal();
      });

      expect(result.current.isPublishModalOpen).toBe(true);

      await waitFor(() => {
        expect(result.current.categories).toEqual(mockCategories);
      });

      expect(mockApiService.request).toHaveBeenCalledWith('/maps/publish/categories', 'GET');
      expect(result.current.loadingCategories).toBe(false);
    });

    it('should handle categories fetch error', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => usePublish(defaultProps));

      act(() => {
        result.current.openPublishModal();
      });

      await waitFor(() => {
        expect(result.current.loadingCategories).toBe(false);
      });

      expect(result.current.categories).toEqual([]);
      expect(result.current.publishError).not.toBeNull();
      expect(result.current.publishError?.code).toBe('FETCH_CATEGORIES_ERROR');
    });

    it('should handle null/undefined categories response', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValue(null);

      const { result } = renderHook(() => usePublish(defaultProps));

      act(() => {
        result.current.openPublishModal();
      });

      await waitFor(() => {
        expect(result.current.loadingCategories).toBe(false);
      });

      expect(result.current.categories).toEqual([]);
      expect(result.current.publishError).toBeNull();
    });
  });

  describe('closePublishModal', () => {
    it('should close modal and clear error', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValue([]);

      const { result } = renderHook(() => usePublish(defaultProps));

      act(() => {
        result.current.openPublishModal();
      });

      await waitFor(() => {
        expect(result.current.isPublishModalOpen).toBe(true);
      });

      act(() => {
        result.current.closePublishModal();
      });

      expect(result.current.isPublishModalOpen).toBe(false);
      expect(result.current.publishError).toBeNull();
    });
  });

  describe('handlePublishSubmit', () => {
    it('should publish successfully with visible layers', async () => {
      const mockResponse = {
        success: true,
        message: 'Published successfully',
        publishedId: 'pub-123',
      };
      (mockApiService.request as jest.Mock).mockResolvedValue(mockResponse);

      const { result } = renderHook(() => usePublish(defaultProps));

      const formData = {
        name: 'Test Map',
        description: 'Test description',
        categories: '["cat1", "cat2"]',
        licence: 'MIT',
        price: '10.50',
      };

      await act(async () => {
        await result.current.handlePublishSubmit(formData);
      });

      expect(result.current.isPublishing).toBe(false);
      expect(result.current.isPublishModalOpen).toBe(false);
      expect(mockOnSuccess).toHaveBeenCalledWith('Published successfully');

      expect(mockApiService.request).toHaveBeenCalledWith(
        expect.stringContaining('/maps/map-123/publish?exportData='),
        'POST',
        expect.objectContaining({
          body: expect.stringContaining('"price":10.5'),
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });

    it('should handle missing resourceId', async () => {
      const propsWithoutId = { ...defaultProps, resourceId: undefined };
      const { result } = renderHook(() => usePublish(propsWithoutId));

      const formData = {
        name: 'Test Map',
        description: 'Test description',
        categories: '["cat1"]',
        licence: 'MIT',
      };

      await act(async () => {
        await result.current.handlePublishSubmit(formData);
      });

      expect(result.current.publishError).not.toBeNull();
      expect(result.current.publishError?.code).toBe('INVALID_RESOURCE_ID');
      expect(mockApiService.request).not.toHaveBeenCalled();
    });

    it('should handle publish error', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValue(new Error('Publish failed'));

      const { result } = renderHook(() => usePublish(defaultProps));

      act(() => {
        result.current.openPublishModal();
      });

      const formData = {
        name: 'Test Map',
        description: 'Test description',
        categories: '["cat1"]',
        licence: 'MIT',
      };

      await act(async () => {
        await result.current.handlePublishSubmit(formData);
      });

      expect(result.current.isPublishing).toBe(false);
      expect(result.current.publishError).not.toBeNull();
      expect(result.current.publishError?.code).toBe('PUBLISH_ERROR');
      expect(result.current.isPublishModalOpen).toBe(true);
    });

    it('should include only visible layers in export config', async () => {
      const mockResponse = { success: true };
      (mockApiService.request as jest.Mock).mockResolvedValue(mockResponse);

      const { result } = renderHook(() => usePublish(defaultProps));

      const formData = {
        name: 'Test Map',
        description: 'Test description',
        categories: '["cat1"]',
        licence: 'MIT',
      };

      await act(async () => {
        await result.current.handlePublishSubmit(formData);
      });

      const callArgs = (mockApiService.request as jest.Mock).mock.calls[0];
      const endpoint = callArgs[0];
      const exportDataParam = endpoint.split('exportData=')[1];
      const decodedConfig = JSON.parse(decodeURIComponent(exportDataParam));

      expect(decodedConfig.layers).toEqual(['layer-1']);
      expect(decodedConfig.format).toBe('png');
      expect(decodedConfig.width).toBe(1920);
      expect(decodedConfig.height).toBe(1080);
      expect(decodedConfig.legend).toBe(true);
    });

    it('should handle price as undefined when not provided', async () => {
      const mockResponse = { success: true };
      (mockApiService.request as jest.Mock).mockResolvedValue(mockResponse);

      const { result } = renderHook(() => usePublish(defaultProps));

      const formData = {
        name: 'Test Map',
        description: 'Test description',
        categories: '["cat1"]',
        licence: 'MIT',
      };

      await act(async () => {
        await result.current.handlePublishSubmit(formData);
      });

      const callArgs = (mockApiService.request as jest.Mock).mock.calls[0];
      const body = JSON.parse(callArgs[2]?.body as string);

      expect(body.price).toBeUndefined();
    });
  });

  describe('clearError', () => {
    it('should clear publish error', () => {
      const { result } = renderHook(() => usePublish(defaultProps));

      act(() => {
        result.current.clearError();
      });

      expect(result.current.publishError).toBeNull();
    });
  });
});
