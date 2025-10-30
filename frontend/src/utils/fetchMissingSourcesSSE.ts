// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { IApiService, CustomError } from '../services/api';
import { MapSource, MapError } from '../components/Maps/maps.interfaces';

function handleApiResponseErrors(sourceId: string, errors: string[]): MapError[] {
  return errors.map((errMsg) => {
    const errorDetails: MapError = {
      id: sourceId,
      type: 'layer',
      error: new CustomError(errMsg, 'API_RESPONSE_ERROR'),
    };
    return errorDetails;
  });
}

type ApiErrorResponse = { status: 'api_error'; errors: MapError[] };
type RejectedResponse = { status: 'rejected'; reason: MapError };
type FulfilledResult = MapSource | ApiErrorResponse | RejectedResponse;

function createRejectedResponse(sourceId: string, error: CustomError): RejectedResponse {
  const reason: MapError = { id: sourceId, type: 'layer', error };
  const rejectedResponse: RejectedResponse = { status: 'rejected', reason };
  return rejectedResponse;
}

export default async function fetchMissingSourcesSSE(
  apiService: IApiService,
  layerIdsToFetch: string[],
  existingSourceIds: Set<string>,
): Promise<{ fetchedSources: MapSource[]; errors: MapError[] }> {
  const sourcesToFetch = layerIdsToFetch.filter((layerId) => !existingSourceIds.has(layerId));

  const fetchPromises = sourcesToFetch.map((sourceId) => {
    const resourceName = `dataLayers/${sourceId}/updateLayer?type=geo`;

    return new Promise<FulfilledResult>((resolve) => {
      let eventSource: EventSource;

      const handleMessage = (event: MessageEvent) => {
        try {
          const responseData = JSON.parse(event.data);
          if (responseData.errors && responseData.errors.length > 0) {
            const apiErrors = handleApiResponseErrors(sourceId, responseData.errors);
            const apiErrorResponse: ApiErrorResponse = { status: 'api_error', errors: apiErrors };
            resolve(apiErrorResponse);
          } else {
            const mapSource: MapSource = { id: sourceId, type: 'geojson', data: responseData.data };
            resolve(mapSource);
          }
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : String(error);
          const customError = new CustomError(
            `Failed to parse SSE data: ${message}`,
            'PARSE_ERROR',
          );
          resolve(createRejectedResponse(sourceId, customError));
        }
      };

      const handleError = (event: Event) => {
        try {
          if ('data' in event && typeof (event as MessageEvent).data === 'string') {
            const responseData = JSON.parse((event as MessageEvent).data);
            if (responseData.errors && responseData.errors.length > 0) {
              const apiErrors = handleApiResponseErrors(sourceId, responseData.errors);
              const apiErrorResponse: ApiErrorResponse = { status: 'api_error', errors: apiErrors };
              resolve(apiErrorResponse);
              return;
            }
          }
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : String(error);
          const customError = new CustomError(
            `Failed to parse SSE error event data: ${message}`,
            'PARSE_ERROR',
          );
          resolve(createRejectedResponse(sourceId, customError));
          eventSource.close();
          return;
        }
        const customError = new CustomError('SSE connection error occurred', 'CONNECTION_ERROR');
        resolve(createRejectedResponse(sourceId, customError));
        eventSource.close();
      };

      eventSource = apiService.subscribeToSse(resourceName, handleMessage, handleError);
    });
  });

  const results = await Promise.allSettled(fetchPromises);

  const fetchedSources: MapSource[] = [];
  const errors: MapError[] = [];

  results.forEach((result) => {
    if (result.status === 'fulfilled') {
      const { value } = result;
      const isObject = value !== null && typeof value === 'object';
      const hasStatus = isObject && 'status' in value;

      if (hasStatus) {
        const response = value;
        if (response.status === 'api_error') {
          errors.push(...response.errors);
        } else if (response.status === 'rejected') {
          errors.push(response.reason);
        }
      } else {
        fetchedSources.push(value);
      }
    } else {
      const { reason } = result;
      errors.push(reason);
    }
  });

  return { fetchedSources, errors };
}
