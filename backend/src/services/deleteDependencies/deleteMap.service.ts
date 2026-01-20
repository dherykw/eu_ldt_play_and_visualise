// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Map } from '@models/map.model.js';
import {
  DeleteActions,
  IMapDependenciesResponse,
} from '../../types/deleteDependencies.types.js';
import { MAP_INCLUDES } from './helpers/fetchMaps.js';

async function fetchMapWithRelations(mapId: string): Promise<Map | null> {
  return Map.findByPk(mapId, {
    attributes: ['id', 'name', 'style_url', 'created_at', 'updated_at'],
    include: MAP_INCLUDES,
  });
}

export async function analyzeMapDependencies(
  mapId: string
): Promise<IMapDependenciesResponse | null> {
  if (!mapId) {
    throw new Error('mapId is required');
  }

  const map = await fetchMapWithRelations(mapId);
  if (!map) {
    return null;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const plainData: any = map.toJSON();

  const hasDependencies =
    (plainData.Reports?.length ?? 0) > 0 ||
    (plainData.Plots?.length ?? 0) > 0 ||
    (plainData.Municipalities?.length ?? 0) > 0;

  return {
    Map: {
      ...plainData,
      actions: hasDependencies
        ? DeleteActions.DISASSOCIATE
        : DeleteActions.REMOVE,
    },
  };
}
