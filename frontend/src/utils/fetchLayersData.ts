// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataItem } from '../pages/Plots/utils/shared';
import { IApiService } from '../services/api';

interface FetchLayersDataResponse {
  data: DataItem[] | null;
  properties: string[];
  errors: string[];
  batch?: boolean;
}

export default async function fetchLayersData(
  apiService: IApiService,
  dataLayerId: string,
  executionId?: string,
): Promise<FetchLayersDataResponse> {
  try {
    const bidParam = executionId ? `&bid=${executionId}` : '';
    const url = `dataLayers/${dataLayerId}/updateLayer?type=plot${bidParam}`;
    const response = await apiService.request<{
      data: DataItem[] | null;
      properties: string[];
      errors?: string[];
      batch?: boolean;
    }>(url, 'GET');

    const { data, properties, errors = [], batch } = response;
    return { data, properties, errors, batch };
  } catch (error: unknown) {
    return {
      data: null,
      properties: [],
      errors: error instanceof Error ? [error.message] : ['Unknown error'],
    };
  }
}
