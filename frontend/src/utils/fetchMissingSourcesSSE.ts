// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { MapError, MapSource } from '../components/Maps/maps.interfaces';
import { CustomError, IApiService } from '../services/api';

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

function createSsePromise(sourceId: string, apiService: IApiService): Promise<FulfilledResult> {
  const resourceName = `dataLayers/${sourceId}/updateLayer?type=geo`;

  return new Promise<FulfilledResult>((resolve) => {
    let eventSource: EventSource;
    let heartbeatTimer: NodeJS.Timeout;
    let promiseResolved = false;
    let isStreamFinished = false;
    let retryCount = 0;
    const maxRetries = 5;
    const baseRetryDelay = 2000;

    const resolveOnce = (value: FulfilledResult) => {
      if (!promiseResolved) {
        promiseResolved = true;
        clearTimeout(heartbeatTimer);
        resolve(value);
      }
    };

    const cleanupAndResolve = (value: FulfilledResult) => {
      if (!promiseResolved) {
        if (eventSource && eventSource.readyState !== EventSource.CLOSED) {
          eventSource.close();
        }
        resolveOnce(value);
      }
    };

    const connect = () => {
      const HEARTBEAT_TIMEOUT = 40000;

      const onTimeout = () => {
        const customError = new CustomError(
          'SSE connection timed out (no heartbeat received)',
          'CONNECTION_ERROR',
        );
        cleanupAndResolve(createRejectedResponse(sourceId, customError));
      };

      const resetHeartbeatTimer = () => {
        clearTimeout(heartbeatTimer);
        heartbeatTimer = setTimeout(onTimeout, HEARTBEAT_TIMEOUT);
      };

      const handleMessage = (event: MessageEvent) => {
        retryCount = 0;
        resetHeartbeatTimer();
        try {
          const responseData = JSON.parse(event.data);
          if (responseData.message === 'ping') {
            return;
          }
          if (responseData.message === 'done') {
            isStreamFinished = true;
            return;
          }
          if (responseData.errors && responseData.errors.length > 0) {
            const apiErrors = handleApiResponseErrors(sourceId, responseData.errors);
            resolveOnce({ status: 'api_error', errors: apiErrors });
          } else {
            const mapSource: MapSource = {
              id: sourceId,
              type: 'geojson',
              data: responseData.data,
              attribution: responseData.attribution ?? null,
            };
            resolveOnce(mapSource);
          }
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : String(error);
          const customError = new CustomError(
            `Failed to parse SSE data: ${message}`,
            'PARSE_ERROR',
          );
          cleanupAndResolve(createRejectedResponse(sourceId, customError));
        }
      };

      const handleError = () => {
        eventSource.close();

        if (isStreamFinished) {
          return;
        }

        retryCount += 1;
        if (retryCount > maxRetries) {
          const customError = new CustomError(
            'SSE connection failed after multiple retries',
            'CONNECTION_ERROR',
          );
          cleanupAndResolve(createRejectedResponse(sourceId, customError));
          return;
        }
        const delay = Math.min(30000, baseRetryDelay * 2 ** retryCount);
        setTimeout(connect, delay);
      };

      eventSource = apiService.subscribeToSse(resourceName, handleMessage, handleError);
      resetHeartbeatTimer();
    };

    connect();
  });
}

export default async function fetchMissingSourcesSSE(
  apiService: IApiService,
  layerIdsToFetch: string[],
  existingSourceIds: Set<string>,
): Promise<{ fetchedSources: MapSource[]; errors: MapError[] }> {
  const sourcesToFetch = layerIdsToFetch.filter((layerId) => !existingSourceIds.has(layerId));
  const fetchPromises = sourcesToFetch.map((sourceId) => createSsePromise(sourceId, apiService));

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
      errors.push(result.reason);
    }
  });

  return { fetchedSources, errors };
}
