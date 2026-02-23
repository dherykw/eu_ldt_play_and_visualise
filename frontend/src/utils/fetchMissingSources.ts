// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { MapError, MapSource } from '../components/Maps/maps.interfaces';
import { CustomError, IApiService } from '../services/api';

function handleApiResponseErrors(sourceId: string, errors: string[]): MapError[] {
  return errors.map((errMsg) => {
    const errorDetails = {
      id: sourceId,
      type: 'layer',
      error: new CustomError(errMsg, 'API_RESPONSE_ERROR'),
    };
    return errorDetails as MapError;
  });
}

async function fetchMissingSources(
  apiService: IApiService,
  layerIdsToFetch: string[],
  existingSourceIds: Set<string>,
): Promise<{ fetchedSources: MapSource[]; errors: MapError[] }> {
  const sourcesToFetch = layerIdsToFetch.filter((layerId) => !existingSourceIds.has(layerId));

  const fetchPromises = sourcesToFetch.map(async (sourceId) => {
    try {
      const responseData = await apiService.request<{
        data: GeoJSON.GeoJSON | null;
        features: string[];
        errors?: string[];
        attribution?: string | null;
      }>(`dataLayers/${sourceId}/updateLayer`, 'GET');

      if (responseData.errors && responseData.errors.length > 0) {
        const apiErrors = handleApiResponseErrors(sourceId, responseData.errors);
        return {
          status: 'api_error',
          errors: apiErrors,
        };
      }

      const { data, attribution } = responseData;
      return { id: sourceId, type: 'geojson', data, attribution: attribution ?? null };
    } catch (error: unknown) {
      let customError: CustomError;
      if (error instanceof CustomError) {
        customError = error;
      } else {
        customError = new CustomError('Unknown error', 'UNKNOWN_ERROR');
      }

      return {
        status: 'rejected',
        reason: {
          id: sourceId,
          type: 'layer',
          error: customError,
        } as MapError,
      };
    }
  });

  const results = await Promise.allSettled(fetchPromises);

  const fetchedSources: MapSource[] = [];
  const errors: MapError[] = [];

  results.forEach((result) => {
    if (result.status === 'fulfilled') {
      const isFulfilledWithValue = result.value && typeof result.value === 'object';
      const hasStatusProperty = isFulfilledWithValue && 'status' in result.value;
      const isApiErrorStatus = hasStatusProperty && result.value.status === 'api_error';

      if (isFulfilledWithValue && hasStatusProperty && isApiErrorStatus) {
        errors.push(...(result.value as { status: 'api_error'; errors: MapError[] }).errors);
      } else {
        const source: MapSource = result.value as MapSource;
        fetchedSources.push(source);
      }
    } else {
      errors.push(result.reason as MapError);
    }
  });

  return { fetchedSources, errors };
}

export default fetchMissingSources;
