// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useMemo } from 'react';
import { LayerItem } from '../models/reports.model';

function useSelectedMapItems(
  watchedIds: string[] | undefined,
  availableItems: LayerItem[],
): LayerItem[] {
  return useMemo(() => {
    const currentWatchedIds = watchedIds ?? [];
    if (currentWatchedIds.length === 0 || availableItems.length === 0) {
      return [];
    }

    const itemMap = new Map(availableItems.map((item) => [item.id, item]));
    const selectedItems = currentWatchedIds
      .map((itemId) => itemMap.get(itemId))
      .filter((item): item is LayerItem => item !== undefined);

    return selectedItems;
  }, [watchedIds, availableItems]);
}

export default useSelectedMapItems;
