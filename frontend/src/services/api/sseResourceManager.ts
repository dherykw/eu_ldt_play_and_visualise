// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { MapError } from '../../components/Maps/maps.interfaces';
import { CustomError, IApiService } from './IApiService';

export interface SseBatchData {
  parameters: { id: string; name: string; type: string; unit: string; values: string[] }[];
  executions: { id: string; parameters: { id: string; value: string }[] }[];
}

export interface SseResource {
  id: string;
  data: unknown;
  attribution?: string;
  batch?: SseBatchData | null;
}

export interface SseCallbacks {
  onData: (resource: SseResource) => void;
  onError: (error: MapError) => void;
  onComplete: (resourceId: string) => void;
}

export class SseResourceManager {
  private readonly apiService: IApiService;

  private readonly activeConnections: Map<string, EventSource>;

  private readonly activeBids: Map<string, string | undefined>;

  private readonly activeCallbacks: Map<string, SseCallbacks>;

  private readonly pendingConnections: Map<string, EventSource>;

  private readonly retries = new Map<EventSource, ReturnType<typeof setTimeout>>();

  private stop(source: EventSource | undefined): void {
    if (!source) return;
    clearTimeout(this.retries.get(source));
    this.retries.delete(source);
    source.close();
  }

  constructor(apiService: IApiService) {
    this.apiService = apiService;
    this.activeConnections = new Map();
    this.activeBids = new Map();
    this.activeCallbacks = new Map();
    this.pendingConnections = new Map();
  }

  public startFetching(resourceIds: string[], callbacks: SseCallbacks, bid?: string): void {
    resourceIds.forEach((id) => {
      if (!this.activeConnections.has(id)) {
        this.activeCallbacks.set(id, callbacks);
        this.activeBids.set(id, bid);
        this.createConnectionForResource(id, callbacks, bid);
      }
    });
  }

  public close(resourceId: string): void {
    if (this.activeConnections.has(resourceId)) {
      this.stop(this.activeConnections.get(resourceId));
      this.activeConnections.delete(resourceId);
    }
    if (this.pendingConnections.has(resourceId)) {
      this.stop(this.pendingConnections.get(resourceId));
      this.pendingConnections.delete(resourceId);
    }
  }

  public abort(): void {
    this.activeConnections.forEach((conn) => this.stop(conn));
    this.activeConnections.clear();
    this.pendingConnections.forEach((conn) => this.stop(conn));
    this.pendingConnections.clear();
    this.retries.forEach(clearTimeout);
    this.retries.clear();
    this.activeBids.clear();
    this.activeCallbacks.clear();
  }

  public updateResourceBid(resourceId: string, bid?: string): boolean {
    if (this.activeBids.get(resourceId) === bid) {
      return false;
    }

    const callbacks = this.activeCallbacks.get(resourceId);
    if (!callbacks) {
      return false;
    }

    this.activeBids.set(resourceId, bid);
    this.createConnectionForResource(resourceId, callbacks, bid);
    return true;
  }

  public hasConnection(resourceId: string): boolean {
    return this.activeConnections.has(resourceId);
  }

  private createConnectionForResource(
    resourceId: string,
    callbacks: SseCallbacks,
    bid?: string,
  ): void {
    const bidParam = bid ? `&bid=${bid}` : '';
    const resourceName = `dataLayers/${resourceId}/updateLayer?type=geo${bidParam}`;
    let retryCount = 0;
    const maxRetries = 3;
    const baseRetryDelay = 3000;
    let eventSource: EventSource;

    const connect = () => {
      const cleanupAndComplete = (error?: CustomError) => {
        if (error) {
          callbacks.onError({ id: resourceId, type: 'layer', error });
        }
        callbacks.onComplete(resourceId);
        if (this.activeConnections.has(resourceId)) {
          this.close(resourceId);
        }
        if (this.pendingConnections.has(resourceId)) {
          this.pendingConnections.delete(resourceId);
        }
      };

      const handleMessage = (event: MessageEvent) => {
        try {
          retryCount = 0;
          const responseData = JSON.parse(event.data);

          if (responseData.message === 'done') {
            if (this.pendingConnections.has(resourceId)) {
              const oldConnection = this.activeConnections.get(resourceId);
              this.stop(oldConnection);
              const newConnection = this.pendingConnections.get(resourceId);
              if (newConnection) {
                this.activeConnections.set(resourceId, newConnection);
              }
              this.pendingConnections.delete(resourceId);
              return;
            }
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
            cleanupAndComplete();
          } else if ('data' in responseData) {
            callbacks.onData({
              id: resourceId,
              data: responseData.data,
              attribution: responseData.attribution,
              batch: responseData.batch ?? null,
            });
          }
        } catch (e: unknown) {
          const message = e instanceof Error ? e.message : String(e);
          const parseError = new CustomError(`Failed to parse SSE data: ${message}`, 'PARSE_ERROR');
          cleanupAndComplete(parseError);
        }
      };

      const handleError = () => {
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
        const source = eventSource;
        clearTimeout(this.retries.get(source));
        this.retries.set(source, setTimeout(() => {
          this.retries.delete(source);
          if (this.activeConnections.get(resourceId) === source
              || this.pendingConnections.get(resourceId) === source) {
            connect();
          }
        }, delay));
      };

      eventSource = this.apiService.subscribeToSse(resourceName, handleMessage, handleError);
      if (this.activeConnections.has(resourceId)) {
        this.pendingConnections.set(resourceId, eventSource);
      } else {
        this.activeConnections.set(resourceId, eventSource);
      }
    };

    connect();
  }
}
