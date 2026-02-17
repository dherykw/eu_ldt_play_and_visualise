// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { CustomError, IApiService } from '../../../src/services/api';
import fetchMissingSources from '../../../src/utils/fetchMissingSources';

describe('fetchMissingSources', () => {
  let mockApiService: IApiService;

  beforeEach(() => {
    mockApiService = {
      request: jest.fn(),
      getAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      subscribeToSse: jest.fn(),
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should return empty arrays when no sources are missing', async () => {
    const layerIdsToFetch = ['id1', 'id2'];
    const existingSourceIds = new Set<string>(['id1', 'id2']);

    const { fetchedSources, errors } = await fetchMissingSources(
      mockApiService,
      layerIdsToFetch,
      existingSourceIds,
    );

    expect(fetchedSources).toEqual([]);
    expect(errors).toEqual([]);
    expect(mockApiService.request).not.toHaveBeenCalled();
  });

  it('should fetch all missing sources successfully', async () => {
    const layerIdsToFetch = ['id1', 'id2'];
    const existingSourceIds = new Set<string>();
    const mockData1 = { type: 'FeatureCollection', features: [] };
    const mockData2 = { type: 'Feature', geometry: { type: 'Point', coordinates: [0, 0] } };

    (mockApiService.request as jest.Mock)
      .mockResolvedValueOnce({ data: mockData1 })
      .mockResolvedValueOnce({ data: mockData2 });

    const { fetchedSources, errors } = await fetchMissingSources(
      mockApiService,
      layerIdsToFetch,
      existingSourceIds,
    );

    expect(mockApiService.request).toHaveBeenCalledTimes(2);
    expect(mockApiService.request).toHaveBeenCalledWith('dataLayers/id1/updateLayer', 'GET');
    expect(mockApiService.request).toHaveBeenCalledWith('dataLayers/id2/updateLayer', 'GET');
    expect(fetchedSources).toEqual([
      { id: 'id1', type: 'geojson', data: mockData1, attribution: null },
      { id: 'id2', type: 'geojson', data: mockData2, attribution: null },
    ]);
    expect(errors).toEqual([]);
  });

  it('should fetch only missing sources when some already exist', async () => {
    const layerIdsToFetch = ['id1', 'id2', 'id3'];
    const existingSourceIds = new Set<string>(['id2']);
    const mockData1 = { type: 'FeatureCollection', features: [] };
    const mockData3 = { type: 'Feature', geometry: { type: 'Point', coordinates: [0, 0] } };

    (mockApiService.request as jest.Mock)
      .mockResolvedValueOnce({ data: mockData1 })
      .mockResolvedValueOnce({ data: mockData3 });

    const { fetchedSources, errors } = await fetchMissingSources(
      mockApiService,
      layerIdsToFetch,
      existingSourceIds,
    );

    expect(mockApiService.request).toHaveBeenCalledTimes(2);
    expect(mockApiService.request).toHaveBeenCalledWith('dataLayers/id1/updateLayer', 'GET');
    expect(mockApiService.request).toHaveBeenCalledWith('dataLayers/id3/updateLayer', 'GET');
    expect(fetchedSources).toEqual([
      { id: 'id1', type: 'geojson', data: mockData1, attribution: null },
      { id: 'id3', type: 'geojson', data: mockData3, attribution: null },
    ]);
    expect(errors).toEqual([]);
  });

  it('should handle CustomError for all missing sources', async () => {
    const layerIdsToFetch = ['id1', 'id2'];
    const existingSourceIds = new Set<string>();
    const error1 = new CustomError('Layer 1 failed', 'LAYER_ERROR_1');
    const error2 = new CustomError('Layer 2 failed', 'LAYER_ERROR_2');

    (mockApiService.request as jest.Mock)
      .mockRejectedValueOnce(error1)
      .mockRejectedValueOnce(error2);

    const { fetchedSources, errors } = await fetchMissingSources(
      mockApiService,
      layerIdsToFetch,
      existingSourceIds,
    );

    expect(mockApiService.request).toHaveBeenCalledTimes(2);
    expect(fetchedSources).toEqual([
      {
        status: 'rejected',
        reason: {
          id: 'id1',
          type: 'layer',
          error: error1,
        },
      },
      {
        status: 'rejected',
        reason: {
          id: 'id2',
          type: 'layer',
          error: error2,
        },
      },
    ]);
    expect(errors).toEqual([]);
  });

  it('should handle unknown error for all missing sources', async () => {
    const layerIdsToFetch = ['id1', 'id2'];
    const existingSourceIds = new Set<string>();
    const unknownError1 = new Error('Something went wrong 1');
    const unknownError2 = new Error('Something went wrong 2');

    (mockApiService.request as jest.Mock)
      .mockRejectedValueOnce(unknownError1)
      .mockRejectedValueOnce(unknownError2);

    const { fetchedSources, errors } = await fetchMissingSources(
      mockApiService,
      layerIdsToFetch,
      existingSourceIds,
    );

    expect(mockApiService.request).toHaveBeenCalledTimes(2);
    expect(fetchedSources).toEqual([
      {
        status: 'rejected',
        reason: {
          id: 'id1',
          type: 'layer',
          error: new CustomError('Unknown error', 'UNKNOWN_ERROR'),
        },
      },
      {
        status: 'rejected',
        reason: {
          id: 'id2',
          type: 'layer',
          error: new CustomError('Unknown error', 'UNKNOWN_ERROR'),
        },
      },
    ]);
    expect(errors).toEqual([]);
  });

  it('should handle a mix of successful fetches and errors', async () => {
    const layerIdsToFetch = ['id1', 'id2', 'id3'];
    const existingSourceIds = new Set<string>();
    const mockData1 = { type: 'FeatureCollection', features: [] };
    const error2 = new CustomError('Layer 2 failed', 'LAYER_ERROR_2');
    const mockData3 = { type: 'Feature', geometry: { type: 'Point', coordinates: [0, 0] } };

    (mockApiService.request as jest.Mock)
      .mockResolvedValueOnce({ data: mockData1 })
      .mockRejectedValueOnce(error2)
      .mockResolvedValueOnce({ data: mockData3 });

    const { fetchedSources, errors } = await fetchMissingSources(
      mockApiService,
      layerIdsToFetch,
      existingSourceIds,
    );

    expect(mockApiService.request).toHaveBeenCalledTimes(3);
    expect(fetchedSources).toEqual([
      { id: 'id1', type: 'geojson', data: mockData1, attribution: null },
      {
        status: 'rejected',
        reason: {
          id: 'id2',
          type: 'layer',
          error: error2,
        },
      },
      { id: 'id3', type: 'geojson', data: mockData3, attribution: null },
    ]);
    expect(errors).toEqual([]);
  });

  it('should handle empty layerIdsToFetch array', async () => {
    const layerIdsToFetch: string[] = [];
    const existingSourceIds = new Set<string>(['id1', 'id2']);

    const { fetchedSources, errors } = await fetchMissingSources(
      mockApiService,
      layerIdsToFetch,
      existingSourceIds,
    );

    expect(fetchedSources).toEqual([]);
    expect(errors).toEqual([]);
    expect(mockApiService.request).not.toHaveBeenCalled();
  });

  it('should handle empty existingSourceIds set', async () => {
    const layerIdsToFetch = ['id1'];
    const existingSourceIds = new Set<string>();
    const mockData1 = { type: 'FeatureCollection', features: [] };

    (mockApiService.request as jest.Mock).mockResolvedValueOnce({ data: mockData1 });

    const { fetchedSources, errors } = await fetchMissingSources(
      mockApiService,
      layerIdsToFetch,
      existingSourceIds,
    );

    expect(mockApiService.request).toHaveBeenCalledTimes(1);
    expect(fetchedSources).toEqual([
      { id: 'id1', type: 'geojson', data: mockData1, attribution: null },
    ]);
    expect(errors).toEqual([]);
  });

  it('should handle API response with embedded errors', async () => {
    const layerIdsToFetch = ['id1'];
    const existingSourceIds = new Set<string>();
    const apiErrorMessage = 'API error message for id1';

    (mockApiService.request as jest.Mock).mockResolvedValueOnce({
      data: null,
      features: [],
      errors: [apiErrorMessage],
    });

    const { fetchedSources, errors } = await fetchMissingSources(
      mockApiService,
      layerIdsToFetch,
      existingSourceIds,
    );

    expect(mockApiService.request).toHaveBeenCalledTimes(1);
    expect(fetchedSources).toEqual([]);
    expect(errors).toEqual([
      {
        id: 'id1',
        type: 'layer',
        error: new CustomError(apiErrorMessage, 'API_RESPONSE_ERROR'),
      },
    ]);
  });

  it('should handle a mix of successful fetches, network errors, and API-embedded errors', async () => {
    const layerIdsToFetch = ['id1', 'id2', 'id3'];
    const existingSourceIds = new Set<string>();
    const mockData1 = { type: 'FeatureCollection', features: [] };
    const networkError2 = new CustomError('Network error for id2', 'NETWORK_ERROR');
    const apiErrorMessage3 = 'API error message for id3';

    (mockApiService.request as jest.Mock)
      .mockResolvedValueOnce({ data: mockData1 })
      .mockRejectedValueOnce(networkError2)
      .mockResolvedValueOnce({ data: null, features: [], errors: [apiErrorMessage3] });

    const { fetchedSources, errors } = await fetchMissingSources(
      mockApiService,
      layerIdsToFetch,
      existingSourceIds,
    );

    expect(mockApiService.request).toHaveBeenCalledTimes(3);
    expect(fetchedSources).toEqual([
      { id: 'id1', type: 'geojson', data: mockData1, attribution: null },
      {
        status: 'rejected',
        reason: {
          id: 'id2',
          type: 'layer',
          error: networkError2,
        },
      },
    ]);
    expect(errors).toEqual([
      { id: 'id3', type: 'layer', error: new CustomError(apiErrorMessage3, 'API_RESPONSE_ERROR') },
    ]);
  });
});
