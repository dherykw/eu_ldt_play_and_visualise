// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it, vi, afterEach } from 'vitest';
import { 
  getPublishCategories,
  uploadAndPublishAsset,
} from '../../../src/services/marketplace.service';
import * as apiAuthUtils from '../../../src/utils/dataLayerData/getAPIAuthInfo';
import * as dataLayerService from '../../../src/services/dataLayerData.service';
import * as marketplaceApiService from '../../../src/services/marketplaceApi.service';

vi.mock('../../../src/utils/dataLayerData/getAPIAuthInfo');

const FAKE_TOKEN = `FAKE-TOKEN-${Date.now()}`;

describe('getPublishCategories', () => {
  it('should return publish categories', async () => {
    const mockCategories = [
      { id: '1', name: 'Root Category 1', description: 'Desc 1', isRoot: true, lifecycleStatus: 'active' },
      { id: '2', name: 'Child Category', description: 'Desc 2', isRoot: false, parentId: '1' },
      { id: '3', name: 'Root Category 2', description: 'Desc 3', isRoot: true, lifecycleStatus: 'active' },
    ];

    vi.mocked(apiAuthUtils.getAPIAuthInfo).mockResolvedValue({
      headers: { Authorization: FAKE_TOKEN },
      errors: [],
    });

    const encoder = new TextEncoder();
    vi.spyOn(dataLayerService, 'getDataFromAPI').mockResolvedValue({
      body: encoder.encode(JSON.stringify(mockCategories)).buffer,
      headers: {},
      errors: [],
    });

    const result = await getPublishCategories('https://marketplace.example.com/categories');

    expect(result).toStrictEqual([
      { id: '1', name: 'Root Category 1', description: 'Desc 1' },
      { id: '3', name: 'Root Category 2', description: 'Desc 3' },
    ]);
  });

  it('should throw error when authentication fails', async () => {
    vi.mocked(apiAuthUtils.getAPIAuthInfo).mockResolvedValue({
      headers: {},
      errors: ['Invalid credentials', 'Token expired'],
    });

    await expect(
      getPublishCategories('https://marketplace.example.com/categories')
    ).rejects.toThrow('Authentication failed: Invalid credentials, Token expired');
  });

  it('should throw error when API call fails', async () => {
    vi.mocked(apiAuthUtils.getAPIAuthInfo).mockResolvedValue({
      headers: { Authorization: FAKE_TOKEN },
      errors: [],
    });

    vi.spyOn(dataLayerService, 'getDataFromAPI').mockResolvedValue({
      body: null,
      headers: {},
      errors: ['Network error', 'Timeout'],
    });

    await expect(
      getPublishCategories('https://marketplace.example.com/categories')
    ).rejects.toThrow('Failed to fetch categories: Network error, Timeout');
  });

  it('should throw error when no data received', async () => {
    vi.mocked(apiAuthUtils.getAPIAuthInfo).mockResolvedValue({
      headers: { Authorization: FAKE_TOKEN },
      errors: [],
    });

    vi.spyOn(dataLayerService, 'getDataFromAPI').mockResolvedValue({
      body: null,
      headers: {},
      errors: [],
    });

    await expect(
      getPublishCategories('https://marketplace.example.com/categories')
    ).rejects.toThrow('Failed to fetch categories: No data received');
  });
});

describe('uploadAndPublishAsset', () => {
  const baseUrl = 'https://marketplace.example.com';
  const mockFileBuffer = Buffer.from('test-file-content');
  const mockFileName = 'test-map.png';
  const mockMetadata = {
    name: 'Test Asset',
    description: 'Test description',
    categories: ['cat1', 'cat2'],
    licence: 'MIT',
    price: 0,
  };

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should successfully upload and publish asset', async () => {
    const mockUploadResponse = { id: 'asset-123' };
    const mockPublishResponse = { id: 'asset-123', status: 'published' };

    vi.mocked(apiAuthUtils.getAPIAuthInfo).mockResolvedValue({
      headers: { Authorization: FAKE_TOKEN },
      errors: [],
    });

    const encoder = new TextEncoder();
    const postDataSpy = vi.spyOn(marketplaceApiService, 'postDataToAPI')
      .mockResolvedValueOnce({
        body: encoder.encode(JSON.stringify(mockUploadResponse)).buffer,
        headers: {},
        statusCode: 200,
        errors: [],
      })
      .mockResolvedValueOnce({
        body: encoder.encode(JSON.stringify(mockPublishResponse)).buffer,
        headers: {},
        statusCode: 200,
        errors: [],
      });

    const result = await uploadAndPublishAsset(
      baseUrl,
      mockFileBuffer,
      mockFileName,
      mockMetadata
    );

    expect(result.data).toStrictEqual(mockPublishResponse);
    expect(result.errors).toStrictEqual([]);

    const uploadCall = postDataSpy.mock.calls[0];
    const formData = uploadCall[2] as FormData;
    const file = formData.get('file') as Blob;
    expect(file.type).toBe('image/png');
  });

  it('should handle upload errors and prefix them with "Upload failed"', async () => {
    vi.mocked(apiAuthUtils.getAPIAuthInfo).mockResolvedValue({
      headers: { Authorization: FAKE_TOKEN },
      errors: [],
    });

    vi.spyOn(marketplaceApiService, 'postDataToAPI').mockResolvedValueOnce({
      body: null,
      headers: {},
      statusCode: 500,
      errors: ['Network timeout', 'Connection refused'],
    });

    const result = await uploadAndPublishAsset(
      baseUrl,
      mockFileBuffer,
      mockFileName,
      mockMetadata
    );

    expect(result.data).toBeNull();
    expect(result.errors).toStrictEqual([
      'Upload failed: Network timeout',
      'Upload failed: Connection refused',
    ]);
  });

  it('should handle unexpected no response body from upload', async () => {
    vi.mocked(apiAuthUtils.getAPIAuthInfo).mockResolvedValue({
      headers: { Authorization: FAKE_TOKEN },
      errors: [],
    });

    vi.spyOn(marketplaceApiService, 'postDataToAPI').mockResolvedValueOnce({
      body: null,
      headers: {},
      statusCode: 200,
      errors: [],
    });

    const result = await uploadAndPublishAsset(
      baseUrl,
      mockFileBuffer,
      mockFileName,
      mockMetadata
    );

    expect(result.data).toBeNull();
    expect(result.errors).toStrictEqual([
      'Unexpected error: No response body from https://marketplace.example.com/assets',
    ]);
  });

  it('should handle JSON parse error from upload response', async () => {
    vi.mocked(apiAuthUtils.getAPIAuthInfo).mockResolvedValue({
      headers: { Authorization: FAKE_TOKEN },
      errors: [],
    });

    const encoder = new TextEncoder();
    vi.spyOn(marketplaceApiService, 'postDataToAPI').mockResolvedValueOnce({
      body: encoder.encode('invalid json {').buffer,
      headers: {},
      statusCode: 200,
      errors: [],
    });

    const result = await uploadAndPublishAsset(
      baseUrl,
      mockFileBuffer,
      mockFileName,
      mockMetadata
    );

    expect(result.data).toBeNull();
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain('Failed to parse upload response:');
  });

  it('should handle publish errors and prefix them with "Publish failed"', async () => {
    const mockUploadResponse = { id: 'asset-123' };

    vi.mocked(apiAuthUtils.getAPIAuthInfo).mockResolvedValue({
      headers: { Authorization: FAKE_TOKEN },
      errors: [],
    });

    const encoder = new TextEncoder();
    const postDataSpy = vi.spyOn(marketplaceApiService, 'postDataToAPI')
      .mockResolvedValueOnce({
        body: encoder.encode(JSON.stringify(mockUploadResponse)).buffer,
        headers: {},
        statusCode: 200,
        errors: [],
      })
      .mockResolvedValueOnce({
        body: null,
        headers: {},
        statusCode: 500,
        errors: ['Invalid metadata', 'Category not found'],
      });

    const result = await uploadAndPublishAsset(
      baseUrl,
      mockFileBuffer,
      'instance-123.pdf',
      mockMetadata
    );

    expect(result.data).toBeNull();
    expect(result.errors).toStrictEqual([
      'Publish failed: Invalid metadata',
      'Publish failed: Category not found',
    ]);

    const uploadCall = postDataSpy.mock.calls[0];
    const formData = uploadCall[2] as FormData;
    const file = formData.get('file') as Blob;
    expect(file.type).toBe('application/pdf');
  });

  it('should handle unexpected no response body from publish', async () => {
    const mockUploadResponse = { id: 'asset-123' };

    vi.mocked(apiAuthUtils.getAPIAuthInfo).mockResolvedValue({
      headers: { Authorization: FAKE_TOKEN },
      errors: [],
    });

    const encoder = new TextEncoder();
    const postDataSpy = vi.spyOn(marketplaceApiService, 'postDataToAPI')
      .mockResolvedValueOnce({
        body: encoder.encode(JSON.stringify(mockUploadResponse)).buffer,
        headers: {},
        statusCode: 200,
        errors: [],
      })
      .mockResolvedValueOnce({
        body: null,
        headers: {},
        statusCode: 200,
        errors: [],
      });

    const result = await uploadAndPublishAsset(
      baseUrl,
      mockFileBuffer,
      mockFileName,
      mockMetadata
    );

    expect(result.data).toBeNull();
    expect(result.errors).toStrictEqual([
      'Unexpected error: No response body from https://marketplace.example.com/assets/asset-123/publish',
    ]);

    const uploadCall = postDataSpy.mock.calls[0];
    const formData = uploadCall[2] as FormData;
    const file = formData.get('file') as Blob;
    expect(file.type).toBe('image/png');
  });

  it('should handle JSON parse error from publish response', async () => {
    const mockUploadResponse = { id: 'asset-123' };

    vi.mocked(apiAuthUtils.getAPIAuthInfo).mockResolvedValue({
      headers: { Authorization: FAKE_TOKEN },
      errors: [],
    });

    const encoder = new TextEncoder();
    const postDataSpy = vi.spyOn(marketplaceApiService, 'postDataToAPI')
      .mockResolvedValueOnce({
        body: encoder.encode(JSON.stringify(mockUploadResponse)).buffer,
        headers: {},
        statusCode: 200,
        errors: [],
      })
      .mockResolvedValueOnce({
        body: encoder.encode('invalid json}').buffer,
        headers: {},
        statusCode: 200,
        errors: [],
      });

    const result = await uploadAndPublishAsset(
      baseUrl,
      mockFileBuffer,
      mockFileName,
      mockMetadata
    );

    expect(result.data).toBeNull();
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain('Failed to parse publish response:');

    const uploadCall = postDataSpy.mock.calls[0];
    const formData = uploadCall[2] as FormData;
    const file = formData.get('file') as Blob;
    expect(file.type).toBe('image/png');
  });

  it('should return null data when authentication fails', async () => {
    vi.mocked(apiAuthUtils.getAPIAuthInfo).mockResolvedValue({
      headers: {},
      errors: ['Invalid credentials', 'Token expired'],
    });

    const result = await uploadAndPublishAsset(
      baseUrl,
      mockFileBuffer,
      mockFileName,
      mockMetadata
    );

    expect(result.data).toBeNull();
    expect(result.errors).toStrictEqual([
      'Invalid credentials',
      'Token expired',
    ]);
  });
});
