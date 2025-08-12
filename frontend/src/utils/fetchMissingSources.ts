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
      const responseData = await apiService.request<unknown>(`dataLayers/${sourceId}/data`, 'get');
      const { data } = responseData as { data: GeoJSON.GeoJSON };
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
      const source: MapSource = result.value as MapSource;
      fetchedSources.push(source);
    } else {
      errors.push(result.reason);
    }
  });

  return { fetchedSources, errors };
}

export default fetchMissingSources;
