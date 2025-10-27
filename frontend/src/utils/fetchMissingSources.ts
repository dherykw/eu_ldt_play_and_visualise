import { MapError, MapSource } from '../components/Maps/maps.interfaces';
import { DataItem } from '../pages/Plots/utils/shared';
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
      }>(`dataLayers/${sourceId}/updateLayer`, 'GET');

      if (responseData.errors && responseData.errors.length > 0) {
        const apiErrors = handleApiResponseErrors(sourceId, responseData.errors);
        return {
          status: 'api_error',
          errors: apiErrors,
        };
      }

      const { data } = responseData;
      return { id: sourceId, type: 'geojson', data };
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

export async function fetchLayersData(
  apiService: IApiService,
  dataLayerId: string,
): Promise<{
    data: DataItem[] | null;
    properties: string[];
    errors: string[];
  }> {
  try {
    const response = await apiService.request<{
      data: DataItem[] | null;
      properties: string[];
      errors?: string[];
    }>(`dataLayers/${dataLayerId}/updateLayer?type=plot`, 'GET');

    const { data, properties, errors = [] } = response;
    return { data, properties, errors };
  } catch (error: unknown) {
    return {
      data: null,
      properties: [],
      errors: error instanceof Error ? [error.message] : ['Unknown error'],
    };
  }
}

export default fetchMissingSources;
