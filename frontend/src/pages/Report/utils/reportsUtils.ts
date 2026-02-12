// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Paez
 */
import { MapLayer, MapPlot, MapsModel } from '../../../models/maps.model';
import { LayerItem } from '../../../models/reports.model';

const extractMapItems = (
  items: (MapLayer | MapPlot)[] | null | undefined,
  defaultName: string = 'Unnamed Item',
): LayerItem[] => {
  if (!items || !Array.isArray(items)) return [];
  return items.map((item) => ({
    id: 'layerId' in item && item.layerId ? item.layerId : item.id,
    name: item.configuration?.name ?? ('name' in item ? item.name : undefined) ?? defaultName,
  }));
};

export function extractMapLayers(map: MapsModel): LayerItem[] {
  return extractMapItems(map.layers, 'Unnamed Layer');
}

export function extractMapPlots(map: MapsModel): LayerItem[] {
  return extractMapItems(map.plots, 'Unnamed Plot');
}

export function transformDataSources(
  sources: (string | { id: string | number })[] | undefined,
): string[] {
  if (!sources || !Array.isArray(sources)) return [];

  return sources
    .filter((source): source is string | { id: string | number } => {
      if (!source) return false;
      if (typeof source === 'string' || typeof source === 'number') return true;
      const isValidObject = typeof source === 'object' && source !== null && 'id' in source;
      const hasValidId = isValidObject && source.id !== null && source.id !== undefined;
      return hasValidId;
    })
    .map((source) => {
      if (typeof source === 'object' && 'id' in source) {
        return String(source.id);
      }
      return String(source);
    });
}
