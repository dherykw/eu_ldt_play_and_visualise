// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataItem } from '../../../src/pages/Plots/utils/shared';
import { IApiService } from '../../../src/services/api/IApiService';
import fetchLayersData from '../../../src/utils/fetchLayersData';

describe('fetchLayersData', () => {
  let mockApiService: jest.Mocked<IApiService>;

  beforeEach(() => {
    mockApiService = {
      request: jest.fn(),
      getAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      subscribeToSse: jest.fn(),
    } as jest.Mocked<IApiService>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Successful requests', () => {
    it('should return data, properties, and errors on successful response', async () => {
      const mockData: DataItem[] = [
        { id: 1, value: 100 },
        { id: 2, value: 200 },
      ];
      const mockProperties = ['id', 'value'];
      const mockErrors = ['warning1'];

      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: mockData,
        properties: mockProperties,
        errors: mockErrors,
      });

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(mockApiService.request).toHaveBeenCalledWith(
        'dataLayers/layer-123/updateLayer?type=plot',
        'GET',
      );
      expect(result).toEqual({
        data: mockData,
        properties: mockProperties,
        errors: mockErrors,
      });
    });

    it('should return empty errors array when errors is undefined in response', async () => {
      const mockData: DataItem[] = [{ id: 1, value: 100 }];
      const mockProperties = ['id', 'value'];

      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: mockData,
        properties: mockProperties,
      });

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result).toEqual({
        data: mockData,
        properties: mockProperties,
        errors: [],
      });
    });

    it('should handle null data correctly', async () => {
      const mockProperties = ['id', 'value'];

      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: null,
        properties: mockProperties,
        errors: [],
      });

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result).toEqual({
        data: null,
        properties: mockProperties,
        errors: [],
      });
    });

    it('should handle empty arrays correctly', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: [],
        properties: [],
        errors: [],
      });

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result).toEqual({
        data: [],
        properties: [],
        errors: [],
      });
    });
  });

  describe('API request parameters', () => {
    it('should call API with correct endpoint and method', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: [],
        properties: [],
        errors: [],
      });

      await fetchLayersData(mockApiService, 'layer-456');

      expect(mockApiService.request).toHaveBeenCalledTimes(1);
      expect(mockApiService.request).toHaveBeenCalledWith(
        'dataLayers/layer-456/updateLayer?type=plot',
        'GET',
      );
    });

    it('should include dataLayerId in the endpoint', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: [],
        properties: [],
        errors: [],
      });

      const dataLayerId = 'test-layer-789';
      await fetchLayersData(mockApiService, dataLayerId);

      expect(mockApiService.request).toHaveBeenCalledWith(
        `dataLayers/${dataLayerId}/updateLayer?type=plot`,
        'GET',
      );
    });

    it('should include query parameter type=plot in endpoint', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: [],
        properties: [],
        errors: [],
      });

      await fetchLayersData(mockApiService, 'layer-123');

      const calledEndpoint = (mockApiService.request as jest.Mock).mock.calls[0][0];
      expect(calledEndpoint).toContain('?type=plot');
    });
  });

  describe('Error handling', () => {
    it('should return error structure when API request fails with Error', async () => {
      const errorMessage = 'Network error';
      (mockApiService.request as jest.Mock).mockRejectedValue(new Error(errorMessage));

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result).toEqual({
        data: null,
        properties: [],
        errors: [errorMessage],
      });
    });

    it('should return generic error message for non-Error exceptions', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValue('string error');

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result).toEqual({
        data: null,
        properties: [],
        errors: ['Unknown error'],
      });
    });

    it('should handle null error', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValue(null);

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result).toEqual({
        data: null,
        properties: [],
        errors: ['Unknown error'],
      });
    });

    it('should handle undefined error', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValue(undefined);

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result).toEqual({
        data: null,
        properties: [],
        errors: ['Unknown error'],
      });
    });

    it('should handle Error object with custom message', async () => {
      const customError = new Error('Custom API error message');
      (mockApiService.request as jest.Mock).mockRejectedValue(customError);

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result.errors).toEqual(['Custom API error message']);
      expect(result.data).toBeNull();
      expect(result.properties).toEqual([]);
    });

    it('should handle object error gracefully', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValue({ code: 500 });

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result).toEqual({
        data: null,
        properties: [],
        errors: ['Unknown error'],
      });
    });
  });

  describe('Data structure validation', () => {
    it('should preserve complex DataItem structure', async () => {
      const complexData: DataItem[] = [
        { id: 1, name: 'Test', value: 100, category: 'type1' },
        { id: 2, name: 'Test2', value: 200, category: 'type2' },
      ];

      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: complexData,
        properties: ['id', 'name', 'value', 'category'],
        errors: [],
      });

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result.data).toEqual(complexData);
    });

    it('should handle multiple errors in response', async () => {
      const multipleErrors = ['error1', 'error2', 'error3'];

      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: null,
        properties: [],
        errors: multipleErrors,
      });

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result.errors).toEqual(multipleErrors);
    });

    it('should handle large datasets', async () => {
      const largeData: DataItem[] = Array.from({ length: 1000 }, (_, i) => ({
        id: i,
        value: i * 10,
      }));

      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: largeData,
        properties: ['id', 'value'],
        errors: [],
      });

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result.data).toHaveLength(1000);
      expect(result.properties).toEqual(['id', 'value']);
    });

    it('should handle properties with special characters', async () => {
      const mockProperties = ['id', 'property-name', 'property_name', 'property.name'];
      const mockData: DataItem[] = [
        { id: 1, 'property-name': 'test', property_name: 100, 'property.name': 'value' },
      ];

      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: mockData,
        properties: mockProperties,
        errors: [],
      });

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result.properties).toEqual(mockProperties);
    });

    it('should handle mixed data types in DataItem', async () => {
      const mixedData: DataItem[] = [
        { id: 1, stringValue: 'text', numberValue: 123 },
        { id: 2, stringValue: 'another', numberValue: 456 },
      ];

      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: mixedData,
        properties: ['id', 'stringValue', 'numberValue'],
        errors: [],
      });

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result.data).toEqual(mixedData);
      expect(result.data?.[0].stringValue).toBe('text');
      expect(result.data?.[1].numberValue).toBe(456);
    });
  });

  describe('Response consistency', () => {
    it('should always return the expected structure even on error', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValue(new Error('Test error'));

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('properties');
      expect(result).toHaveProperty('errors');
      expect(Array.isArray(result.properties)).toBe(true);
      expect(Array.isArray(result.errors)).toBe(true);
    });

    it('should not throw unhandled exceptions', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValue(new Error('Catastrophic failure'));

      await expect(fetchLayersData(mockApiService, 'layer-123')).resolves.toBeDefined();
    });
  });

  describe('executionId (batch) parameter', () => {
    it('should not include bid parameter when executionId is undefined', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: [],
        properties: [],
        errors: [],
      });

      await fetchLayersData(mockApiService, 'layer-123', undefined);

      expect(mockApiService.request).toHaveBeenCalledWith(
        'dataLayers/layer-123/updateLayer?type=plot',
        'GET',
      );
    });

    it('should include bid parameter when executionId is provided', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: [],
        properties: [],
        errors: [],
      });

      await fetchLayersData(mockApiService, 'layer-123', 'exec-456');

      expect(mockApiService.request).toHaveBeenCalledWith(
        'dataLayers/layer-123/updateLayer?type=plot&bid=exec-456',
        'GET',
      );
    });

    it('should return batch flag from response when present', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: [{ id: 1, value: 10 }],
        properties: ['id', 'value'],
        errors: [],
        batch: true,
      });

      const result = await fetchLayersData(mockApiService, 'layer-123', 'exec-456');

      expect(result.batch).toBe(true);
    });

    it('should return undefined batch flag when not present in response', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValue({
        data: [],
        properties: [],
        errors: [],
      });

      const result = await fetchLayersData(mockApiService, 'layer-123');

      expect(result.batch).toBeUndefined();
    });
  });
});
