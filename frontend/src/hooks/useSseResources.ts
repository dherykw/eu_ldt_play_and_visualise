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

export type LayerBids = Record<string, string>;

function groupIdsByExecution(ids: string[], bids: LayerBids): Map<string, string[]> {
  const byExecution = new Map<string, string[]>();
  for (const id of ids) {
    const execId = bids[id];
    const group = byExecution.get(execId) ?? [];
    group.push(id);
    byExecution.set(execId, group);
  }
  return byExecution;
}

function fetchNewIds(
  newIds: string[],
  currentBids: LayerBids | undefined,
  callbacks: SseCallbacks,
  manager: SseResourceManager,
) {
  const idsWithBid = currentBids ? newIds.filter((id) => id in currentBids) : [];
  const idsWithoutBid = currentBids ? newIds.filter((id) => !(id in currentBids)) : newIds;

  if (idsWithoutBid.length > 0) {
    manager.startFetching(idsWithoutBid, callbacks);
  }
  if (idsWithBid.length > 0 && currentBids) {
    const byExecution = groupIdsByExecution(idsWithBid, currentBids);
    for (const [execId, ids] of byExecution) {
      manager.startFetching(ids, callbacks, execId);
    }
  }
}

function updateExistingBids(
  existingIds: string[],
  currentBids: LayerBids,
  manager: SseResourceManager,
): string[] {
  const updatedIds: string[] = [];
  const targetIds = existingIds.filter((id) => id in currentBids);
  for (const targetId of targetIds) {
    if (manager.updateResourceBid(targetId, currentBids[targetId])) {
      updatedIds.push(targetId);
    }
  }
  return updatedIds;
}

export interface UseSseResourcesResult {
  resources: SseResource[];
  errors: MapError[];
  isLoading: boolean;
}

export const useSseResources = (
  manager: SseResourceManager,
  resourceIds: string[],
  bids?: LayerBids,
): UseSseResourcesResult => {
  const [resources, setResources] = useState<SseResource[]>([]);
  const [errors, setErrors] = useState<MapError[]>([]);
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const fetchedIdsRef = useRef<Set<string>>(new Set());
  const bidsRef = useRef<LayerBids | undefined>(bids);
  bidsRef.current = bids;

  const resourceIdKey = useMemo(() => {
    const sortedIds = [...resourceIds].sort((a, b) => a.localeCompare(b));
    return JSON.stringify(sortedIds);
  }, [resourceIds]);

  const bidsKey = useMemo(
    () => (bids ? JSON.stringify(Object.entries(bids).sort(([a], [b]) => a.localeCompare(b))) : ''),
    [bids],
  );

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

    const currentBids = bidsRef.current;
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

      fetchNewIds(newIds, currentBids, callbacks, manager);
    }

    if (existingIds.length > 0 && currentBids) {
      const updatedIds = updateExistingBids(existingIds, currentBids, manager);
      if (updatedIds.length > 0) {
        setLoadingIds((prev) => {
          const updated = new Set(prev);
          updatedIds.forEach((id) => updated.add(id));
          return updated;
        });
      }
    }
  }, [
    manager,
    resourceIdKey,
    bidsKey,
    handleResourceData,
    handleResourceError,
    handleResourceComplete,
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
