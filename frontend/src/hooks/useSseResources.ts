// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useState, useEffect, useMemo } from 'react';
import { IApiService } from '../services/api';
import { MapError } from '../components/Maps/maps.interfaces';
import { SseResourceManager, SseCallbacks, SseResource } from '../services/api/sseResourceManager';

export interface UseSseResourcesResult {
  resources: SseResource[];
  errors: MapError[];
  isLoading: boolean;
}

export const useSseResources = (
  apiService: IApiService,
  resourceIds: string[],
): UseSseResourcesResult => {
  const [resources, setResources] = useState<SseResource[]>([]);
  const [errors, setErrors] = useState<MapError[]>([]);
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());

  const manager = useMemo(() => new SseResourceManager(apiService), [apiService]);

  const resourceIdKey = useMemo(() => {
    const sortedIds = [...resourceIds].sort((a, b) => a.localeCompare(b));
    return JSON.stringify(sortedIds);
  }, [resourceIds]);

  useEffect(() => {
    const parsedResourceIds = JSON.parse(resourceIdKey) as string[];
    if (!apiService || parsedResourceIds.length === 0) {
      setResources([]);
      setErrors([]);
      setLoadingIds(new Set());
      return () => {
        manager.abort();
      };
    }

    setLoadingIds(new Set(parsedResourceIds));
    setResources([]);
    setErrors([]);

    const callbacks: SseCallbacks = {
      onData: (resource: SseResource) => {
        setResources((prev) => [...prev, resource]);
      },
      onError: (error: MapError) => {
        setErrors((prev) => [...prev, error]);
      },
      onComplete: (resourceId: string) => {
        setLoadingIds((prev) => {
          const nextState = new Set(prev);
          nextState.delete(resourceId);
          return nextState;
        });
      },
    };

    manager.startFetching(parsedResourceIds, callbacks);

    return () => {
      manager.abort();
    };
  }, [apiService, resourceIdKey, manager]);

  const isLoading = loadingIds.size > 0;

  return useMemo(() => ({ resources, errors, isLoading }), [resources, errors, isLoading]);
};
