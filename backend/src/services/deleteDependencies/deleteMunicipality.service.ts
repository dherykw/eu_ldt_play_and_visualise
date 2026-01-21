// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Municipality } from '@models/municipality.model.js';
import { Map as MapModel } from '../../models/map.model.js';
import { IMunicipalityDependenciesResponse } from '../../types/deleteDependencies.types.js';
import { processMunicipalityDependencies } from '../../utils/deleteDependencies/processDependencieshelper.js';
import { processDeleteMunicipalityDependencies } from './deleteDependencies.service.js';

async function fetchMunicipalityWithRelations(
  municipalityId: string
): Promise<Municipality | null> {
  return Municipality.findByPk(municipalityId, {
    attributes: ['id', 'name', 'region', 'created_at', 'updated_at'],
    include: [
      {
        model: MapModel,
        as: 'Maps',
        through: { attributes: [] },
        attributes: ['id', 'name', 'style_url', 'created_at', 'updated_at'],
        required: false,
      },
    ],
  });
}

export async function analyzeMunicipalitiesDependencies(
  municipalityId: string
): Promise<IMunicipalityDependenciesResponse | null> {
  if (!municipalityId) {
    throw new Error('municipalityId is required');
  }

  const municipality = await fetchMunicipalityWithRelations(municipalityId);
  if (!municipality) {
    return null;
  }

  const plainData = municipality.toJSON();

  const result = processMunicipalityDependencies(plainData);

  return result;
}

export async function cascadeDeleteMunicipality(
  municipalityWithDependencies: IMunicipalityDependenciesResponse,
  userId: string,
  t: any
): Promise<void> {
  const { Municipality: municipality } = municipalityWithDependencies;

  for (const map of municipality.Maps ?? []) {
    await processDeleteMunicipalityDependencies(map, t);
  }
}
