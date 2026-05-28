// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act, waitFor } from '@testing-library/react';
import { usePublish, Category } from '../../../src/hooks/usePublish';
import { IApiService } from '../../../src/services/api/IApiService';

describe('usePublish', () => {
  const mockApiService: Partial<IApiService> = {
    request: jest.fn(),
  };

  const mockOnSuccess = jest.fn();

  const defaultProps = {
    resourceType: 'maps' as const,
    resourceId: 'map-123',
    apiService: mockApiService as IApiService,
    exportConfig: {
      format: 'png',
      width: 1920,
      height: 1080,
      legend: true,
      layers: ['layer-1'],
    },
    onSuccess: mockOnSuccess,
  };

  beforeEach(() => {
    jest.clearAllMocks();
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

      expect(mockApiService.request).toHaveBeenCalledWith('/marketplace/categories', 'GET');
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
    it('should successfully publish a map to marketplace', async () => {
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
        categories: ['cat1', 'cat2'],
        licence: 'EUPL-1.2',
        price: '10.50',
      };

      await act(async () => {
        await result.current.handlePublishSubmit(formData);
      });

      expect(result.current.isPublishing).toBe(false);
      expect(result.current.isPublishModalOpen).toBe(false);
      expect(mockOnSuccess).toHaveBeenCalledWith('Published successfully');

      const callArgs = (mockApiService.request as jest.Mock).mock.calls[0];
      const endpoint = callArgs[0];

      expect(endpoint).toContain('/maps/map-123/publish?exportData=');
      expect(mockApiService.request).toHaveBeenCalledWith(
        endpoint,
        'POST',
        expect.objectContaining({
          body: expect.stringContaining('"price":10.5'),
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });

    it('should reject publish when resource ID is missing', async () => {
      const propsWithoutId = { ...defaultProps, resourceId: undefined };
      const { result } = renderHook(() => usePublish(propsWithoutId));

      const formData = {
        name: 'Test Map',
        description: 'Test description',
        categories: ['cat1'],
        licence: 'EUPL-1.2',
      };

      await act(async () => {
        await result.current.handlePublishSubmit(formData);
      });

      expect(result.current.publishError).not.toBeNull();
      expect(result.current.publishError?.code).toBe('INVALID_RESOURCE_ID');
      expect(mockApiService.request).not.toHaveBeenCalled();
    });

    it('should handle API errors during publish', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValue(new Error('Publish failed'));

      const { result } = renderHook(() => usePublish(defaultProps));

      act(() => {
        result.current.openPublishModal();
      });

      const formData = {
        name: 'Test Map',
        description: 'Test description',
        categories: ['cat1'],
        licence: 'EUPL-1.2',
      };

      await act(async () => {
        await result.current.handlePublishSubmit(formData);
      });

      expect(result.current.isPublishing).toBe(false);
      expect(result.current.publishError).not.toBeNull();
      expect(result.current.publishError?.code).toBe('PUBLISH_ERROR');
      expect(result.current.isPublishModalOpen).toBe(true);
    });

    it('should allow publishing without price', async () => {
      const mockResponse = { success: true };
      (mockApiService.request as jest.Mock).mockResolvedValue(mockResponse);

      const { result } = renderHook(() => usePublish(defaultProps));

      const formData = {
        name: 'Test Map',
        description: 'Test description',
        categories: ['cat1'],
        licence: 'EUPL-1.2',
      };

      await act(async () => {
        await result.current.handlePublishSubmit(formData);
      });

      const callArgs = (mockApiService.request as jest.Mock).mock.calls[0];
      const body = JSON.parse(callArgs[2]?.body as string);

      expect(body.price).toBeUndefined();
    });
    it('should publish with price and multiple categories', async () => {
      const mockResponse = { success: true };
      (mockApiService.request as jest.Mock).mockResolvedValue(mockResponse);

      const { result } = renderHook(() => usePublish(defaultProps));

      const formData = {
        name: 'Test Map',
        description: 'Test description',
        categories: ['cat1', 'cat2'],
        licence: 'EUPL-1.2',
        price: '5.00',
      };

      await act(async () => {
        await result.current.handlePublishSubmit(formData);
      });

      const callArgs = (mockApiService.request as jest.Mock).mock.calls[0];
      const body = JSON.parse(callArgs[2]?.body as string);

      expect(body).toEqual({
        name: 'Test Map',
        description: 'Test description',
        categories: ['cat1', 'cat2'],
        licence: 'EUPL-1.2',
        price: 5.0,
      });
    });

    it('should successfully publish an instance to marketplace', async () => {
      const mockResponse = { success: true, message: 'Instance published' };
      (mockApiService.request as jest.Mock).mockResolvedValue(mockResponse);

      const instanceProps = {
        resourceType: 'instances' as const,
        resourceId: 'instance-123',
        apiService: mockApiService as IApiService,
        onSuccess: mockOnSuccess,
      };

      const { result } = renderHook(() => usePublish(instanceProps));

      const formData = {
        name: 'Test Instance',
        description: 'Instance description',
        categories: ['cat1'],
        licence: 'EUPL-1.2',
      };

      await act(async () => {
        await result.current.handlePublishSubmit(formData);
      });

      expect(result.current.isPublishing).toBe(false);
      expect(result.current.isPublishModalOpen).toBe(false);
      expect(mockOnSuccess).toHaveBeenCalledWith('Instance published');

      const callArgs = (mockApiService.request as jest.Mock).mock.calls[0];
      const endpoint = callArgs[0];
      const method = callArgs[1];
      const options = callArgs[2];
      const body = JSON.parse(options?.body as string);

      expect(endpoint).toBe('/instances/instance-123/publish');
      expect(method).toBe('POST');
      expect(options.headers).toEqual({ 'Content-Type': 'application/json' });
      expect(body).toEqual({
        name: 'Test Instance',
        description: 'Instance description',
        categories: ['cat1'],
        licence: 'EUPL-1.2',
      });
    });

    it('should successfully publish a plot to marketplace', async () => {
      const mockResponse = { success: true, message: 'Plot published' };
      (mockApiService.request as jest.Mock).mockResolvedValue(mockResponse);

      const plotProps = {
        resourceType: 'plots' as const,
        resourceId: 'plot-123',
        apiService: mockApiService as IApiService,
        exportConfig: {
          format: 'png',
          width: 1920,
          height: 1080,
          legend: true,
        },
        onSuccess: mockOnSuccess,
      };

      const { result } = renderHook(() => usePublish(plotProps));

      const formData = {
        name: 'Test Plot',
        description: 'Plot description',
        categories: ['cat1'],
        licence: 'EUPL-1.2',
      };

      await act(async () => {
        await result.current.handlePublishSubmit(formData);
      });

      expect(result.current.isPublishing).toBe(false);
      expect(result.current.isPublishModalOpen).toBe(false);
      expect(mockOnSuccess).toHaveBeenCalledWith('Plot published');

      const callArgs = (mockApiService.request as jest.Mock).mock.calls[0];
      const endpoint = callArgs[0];
      const method = callArgs[1];
      const options = callArgs[2];

      expect(endpoint).toContain('/plots/plot-123/publish?exportData=');
      expect(method).toBe('POST');
      expect(options.headers).toEqual({ 'Content-Type': 'application/json' });

      const exportDataParam = endpoint.split('exportData=')[1];
      const decodedConfig = JSON.parse(decodeURIComponent(exportDataParam));

      expect(decodedConfig.format).toBe('png');
      expect(decodedConfig.width).toBe(1920);
      expect(decodedConfig.height).toBe(1080);
      expect(decodedConfig.legend).toBe(true);
      expect(decodedConfig.layers).toBeUndefined();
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
