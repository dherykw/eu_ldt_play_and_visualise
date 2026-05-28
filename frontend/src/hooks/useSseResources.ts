// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapError } from '../components/Maps/maps.interfaces';
import { SseCallbacks, SseResource, SseResourceManager } from '../services/api/sseResourceManager';

export interface LayerBid {
  layerId: string;
  executionId: string;
}

export interface UseSseResourcesResult {
  resources: SseResource[];
  errors: MapError[];
  isLoading: boolean;
}

export const useSseResources = (
  manager: SseResourceManager,
  resourceIds: string[],
  bid?: LayerBid,
): UseSseResourcesResult => {
  const [resources, setResources] = useState<SseResource[]>([]);
  const [errors, setErrors] = useState<MapError[]>([]);
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const fetchedIdsRef = useRef<Set<string>>(new Set());

  const resourceIdKey = useMemo(() => {
    const sortedIds = [...resourceIds].sort((a, b) => a.localeCompare(b));
    return JSON.stringify(sortedIds);
  }, [resourceIds]);

  const bidKey = useMemo(() => (bid ? `${bid.layerId}:${bid.executionId}` : ''), [bid]);

  const handleResourceData = useCallback((resource: SseResource) => {
    setResources((prev) => {
      const existingIndex = prev.findIndex((r) => r.id === resource.id);
      if (existingIndex !== -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...resource,
          batch: resource.batch ?? prev[existingIndex].batch,
        };
        return updated;
      }
      return [...prev, resource];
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
    const existingIds = parsedResourceIds.filter((id) => fetchedIdsRef.current.has(id));

    if (newIds.length > 0) {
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

      const idsWithBid = bid ? newIds.filter((id) => id === bid.layerId) : [];
      const idsWithoutBid = bid ? newIds.filter((id) => id !== bid.layerId) : newIds;

      if (idsWithoutBid.length > 0) {
        manager.startFetching(idsWithoutBid, callbacks);
      }
      if (idsWithBid.length > 0 && bid) {
        manager.startFetching(idsWithBid, callbacks, bid.executionId);
      }
    }

    if (existingIds.length > 0 && bid) {
      const targetId = existingIds.find((id) => id === bid.layerId);
      if (targetId) {
        setLoadingIds((prev) => {
          const updated = new Set(prev);
          updated.add(targetId);
          return updated;
        });
        manager.updateResourceBid(targetId, bid.executionId);
      }
    }
  }, [
    manager,
    resourceIdKey,
    bidKey,
    handleResourceData,
    handleResourceError,
    handleResourceComplete,
    bid,
  ]);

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
