/* eslint-disable implicit-arrow-linebreak */
/* eslint-disable prettier/prettier */
import { IApiService, CustomError } from '../services/api';
import { MapSource, MapError } from '../components/Maps/maps.interfaces';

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
      }>(`dataLayers/${sourceId}/data`, 'get');

      if (responseData.errors && responseData.errors.length > 0) {
        const apiErrors: MapError[] = responseData.errors.map(
          (errMsg) =>
            ({
              id: sourceId,
              type: 'layer',
              error: new CustomError(errMsg, 'API_RESPONSE_ERROR'),
            } as MapError),
        );
        return { status: 'api_error', errors: apiErrors };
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
      if (result.value && typeof result.value === 'object' && 'status' in result.value && result.value.status === 'api_error') {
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
