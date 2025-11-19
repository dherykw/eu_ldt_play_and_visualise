// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { IApiService, CustomError } from './IApiService';
import { MapError } from '../../components/Maps/maps.interfaces';

export interface SseResource {
  id: string;
  data: unknown;
}

export interface SseCallbacks {
  onData: (resource: SseResource) => void;
  onError: (error: MapError) => void;
  onComplete: (resourceId: string) => void;
}

export class SseResourceManager {
  private readonly apiService: IApiService;

  private readonly activeConnections: Map<string, EventSource>;

  constructor(apiService: IApiService) {
    this.apiService = apiService;
    this.activeConnections = new Map();
  }

  public startFetching(resourceIds: string[], callbacks: SseCallbacks): void {
    this.abort();
    resourceIds.forEach((id) => {
      this.createConnectionForResource(id, callbacks);
    });
  }

  public close(resourceId: string): void {
    if (this.activeConnections.has(resourceId)) {
      this.activeConnections.get(resourceId)?.close();
      this.activeConnections.delete(resourceId);
    }
  }

  public abort(): void {
    this.activeConnections.forEach((conn) => conn.close());
    this.activeConnections.clear();
  }

  private createConnectionForResource(resourceId: string, callbacks: SseCallbacks): void {
    const resourceName = `dataLayers/${resourceId}/updateLayer?type=geo`;
    let heartbeatTimer: NodeJS.Timeout;
    let retryCount = 0;
    const maxRetries = 5;
    const baseRetryDelay = 2000;
    let eventSource: EventSource;

    const connect = () => {
      const HEARTBEAT_TIMEOUT = 40000;

      const cleanupAndComplete = (error?: CustomError) => {
        clearTimeout(heartbeatTimer);
        if (error) {
          callbacks.onError({ id: resourceId, type: 'layer', error });
        }
        callbacks.onComplete(resourceId);
        this.close(resourceId);
      };

      const resetHeartbeatTimer = () => {
        clearTimeout(heartbeatTimer);
        heartbeatTimer = setTimeout(() => {
          const timeoutError = new CustomError('SSE connection timed out', 'CONNECTION_ERROR');
          cleanupAndComplete(timeoutError);
        }, HEARTBEAT_TIMEOUT);
      };

      const handleMessage = (event: MessageEvent) => {
        try {
          retryCount = 0;
          resetHeartbeatTimer();
          const responseData = JSON.parse(event.data);

          if (responseData.message === 'ping') return;

          if (responseData.message === 'done') {
            cleanupAndComplete();
            return;
          }

          if (responseData.errors && responseData.errors.length > 0) {
            responseData.errors.forEach((errMsg: string) => {
              callbacks.onError({
                id: resourceId,
                type: 'layer',
                error: new CustomError(errMsg, 'API_RESPONSE_ERROR'),
              });
            });
            this.close(resourceId);
          } else if ('data' in responseData) {
            callbacks.onData({ id: resourceId, data: responseData.data });
          }
        } catch (e: unknown) {
          const message = e instanceof Error ? e.message : String(e);
          const parseError = new CustomError(`Failed to parse SSE data: ${message}`, 'PARSE_ERROR');
          cleanupAndComplete(parseError);
        }
      };

      const handleError = () => {
        clearTimeout(heartbeatTimer);
        if (eventSource) {
          eventSource.close();
        }
        retryCount += 1;
        if (retryCount > maxRetries) {
          const retryError = new CustomError(
            'SSE connection failed after multiple retries',
            'CONNECTION_ERROR',
          );
          cleanupAndComplete(retryError);
          return;
        }
        const delay = Math.min(30000, baseRetryDelay * 2 ** retryCount);
        setTimeout(connect, delay);
      };

      eventSource = this.apiService.subscribeToSse(resourceName, handleMessage, handleError);
      this.activeConnections.set(resourceId, eventSource);
      resetHeartbeatTimer();
    };

    connect();
  }
}
