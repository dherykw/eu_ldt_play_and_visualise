// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { MapError } from '../components/Maps/maps.interfaces';
import { SseResourceManager, SseCallbacks, SseResource } from '../services/api/sseResourceManager';

export interface UseSseResourcesResult {
  resources: SseResource[];
  errors: MapError[];
  isLoading: boolean;
}

export const useSseResources = (
  manager: SseResourceManager,
  resourceIds: string[],
): UseSseResourcesResult => {
  const [resources, setResources] = useState<SseResource[]>([]);
  const [errors, setErrors] = useState<MapError[]>([]);
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const fetchedIdsRef = useRef<Set<string>>(new Set());

  const resourceIdKey = useMemo(() => {
    const sortedIds = [...resourceIds].sort((a, b) => a.localeCompare(b));
    return JSON.stringify(sortedIds);
  }, [resourceIds]);

  const handleResourceData = useCallback((resource: SseResource) => {
    setResources((prev) => {
      const exists = prev.some((r) => r.id === resource.id);
      return exists ? prev : [...prev, resource];
    });
  }, []);

  const handleResourceError = useCallback((error: MapError) => {
    setErrors((prev) => [...prev, error]);
  }, []);

  const handleResourceComplete = useCallback((resourceId: string) => {
    setLoadingIds((prev) => {
      const nextState = new Set(prev);
      nextState.delete(resourceId);
      return nextState;
    });
  }, []);

  useEffect(() => {
    const parsedResourceIds = JSON.parse(resourceIdKey) as string[];

    if (parsedResourceIds.length === 0) {
      setResources([]);
      setErrors([]);
      setLoadingIds(new Set());
      fetchedIdsRef.current = new Set();
      manager.abort();
      return;
    }

    const newIds = parsedResourceIds.filter((id) => !fetchedIdsRef.current.has(id));

    if (newIds.length === 0) {
      return;
    }

    newIds.forEach((id) => fetchedIdsRef.current.add(id));

    setLoadingIds((prev) => {
      const updated = new Set(prev);
      newIds.forEach((id) => updated.add(id));
      return updated;
    });

    const callbacks: SseCallbacks = {
      onData: handleResourceData,
      onError: handleResourceError,
      onComplete: handleResourceComplete,
    };

    manager.startFetching(newIds, callbacks);
  }, [manager, resourceIdKey, handleResourceData, handleResourceError, handleResourceComplete]);

  useEffect(() => {
    return () => {
      manager.abort();
      setResources([]);
      setErrors([]);
      setLoadingIds(new Set());
      fetchedIdsRef.current = new Set();
    };
  }, [manager]);

  const isLoading = loadingIds.size > 0;

  return useMemo(() => ({ resources, errors, isLoading }), [resources, errors, isLoading]);
};
