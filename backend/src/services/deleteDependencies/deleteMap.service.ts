// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Map } from '@models/map.model.js';
import { IMapDependenciesResponse } from '../../types/deleteDependencies.types.js';
import { processMapDependencies } from '../../utils/deleteDependencies/processDependencieshelper.js';
import { processDeleteMapDependencies } from './deleteDependencies.service.js';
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

  const plainData = map.toJSON();

  const result = processMapDependencies(plainData);

  return result;
}

export async function cascadeDeleteMap(
  mapWithDependencies: IMapDependenciesResponse,
  userId: string,
  t: any
): Promise<void> {
  const { Map: map } = mapWithDependencies;
  await processDeleteMapDependencies(map, userId, t);
}
