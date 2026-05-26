// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it, vi } from 'vitest';
import { getPublishCategories } from '../../../src/services/marketplace.service';
import * as apiAuthUtils from '../../../src/utils/dataLayerData/getAPIAuthInfo';
import * as dataLayerService from '../../../src/services/dataLayerData.service';

vi.mock('../../../src/utils/dataLayerData/getAPIAuthInfo');

describe('getPublishCategories', () => {
  it('should return publish categories', async () => {
    const mockCategories = [
      { id: '1', name: 'Root Category 1', description: 'Desc 1', isRoot: true, lifecycleStatus: 'active' },
      { id: '2', name: 'Child Category', description: 'Desc 2', isRoot: false, parentId: '1' },
      { id: '3', name: 'Root Category 2', description: 'Desc 3', isRoot: true, lifecycleStatus: 'active' },
    ];

    vi.mocked(apiAuthUtils.getAPIAuthInfo).mockResolvedValue({
      headers: { Authorization: 'Bearer token' },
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
      headers: { Authorization: 'Bearer token' },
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
      headers: { Authorization: 'Bearer token' },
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
