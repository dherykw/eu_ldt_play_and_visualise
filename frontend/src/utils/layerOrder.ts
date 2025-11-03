// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import { MapLayer } from '../models/maps.model';

export function sortByBeforeKey(layers: MapLayer[]): MapLayer[] {
  if (!Array.isArray(layers) || layers.length <= 1) return layers ?? [];

  const byKey = new Map<string, MapLayer>();
  layers.forEach((l) => {
    const key = l.configuration?.key;
    if (key) byKey.set(key, l);
  });

  const isHead = (l: MapLayer) => {
    const bk = l.configuration?.beforeKey;
    return !bk || !byKey.has(bk);
  };

  const heads = layers.filter(isHead);
  const visited = new Set<string>();
  const result: MapLayer[] = [];

  const appendChainFromHead = (head: MapLayer) => {
    let curr: MapLayer | undefined = head;
    while (curr) {
      const key: string = curr.configuration?.key;
      if (key && visited.has(key)) break;
      result.push(curr);
      if (key) visited.add(key);

      curr = layers.find(
        (l) => l.configuration?.beforeKey === key && !visited.has(l.configuration?.key ?? ''),
      );
      if (!curr) break;
    }
  };

  heads.forEach((h) => appendChainFromHead(h));

  layers.forEach((l) => {
    const key = l.configuration?.key ?? '';
    if (!key || !visited.has(key)) {
      appendChainFromHead(l);
    }
  });

  return result;
}

export function withBeforeKeysFromOrder(ordered: MapLayer[]): MapLayer[] {
  return ordered.map((l, i) => ({
    ...l,
    configuration: {
      ...l.configuration,
      beforeKey: i === 0 ? null : ordered[i - 1].configuration.key,
    },
  }));
}
