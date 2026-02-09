// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataLayer } from '@models/dataLayer.model.js';
import { MapDatalayer } from '@models/mapDatalayer.model.js';
import { Municipality } from '@models/municipality.model.js';
import { Plot } from '@models/plot.model.js';
import { Report } from '@models/report.model.js';
import { Op } from 'sequelize';
import { Map as MapModel } from '../../../models/map.model.js';

export const MAP_INCLUDES = [
  {
    model: MapDatalayer,
    as: 'MapDatalayers',
    attributes: ['key', 'id', 'datalayer_id', 'configuration'],
    required: false,
    include: [
      {
        model: DataLayer,
        attributes: ['id', 'name', 'created_at', 'updated_at'],
        required: false,
      },
    ],
  },
  {
    model: Municipality,
    as: 'Municipalities',
    through: { attributes: [] },
    attributes: ['id', 'name', 'created_at', 'updated_at'],
  },
  {
    model: Report,
    as: 'Reports',
    attributes: ['id', 'name', 'layers', 'plots', 'created_at', 'updated_at'],
  },
  {
    model: Plot,
    through: { attributes: [] },
    attributes: ['id', 'name', 'plot_type', 'created_at', 'updated_at'],
  },
];

export async function fetchMapsByStyleUrl(
  dataLayerIds: string[]
): Promise<MapModel[]> {
  if (dataLayerIds.length === 0) return [];

  return MapModel.findAll({
    where: {
      style_url: { [Op.in]: dataLayerIds },
    },
    attributes: ['id', 'name', 'style_url', 'created_at', 'updated_at'],
    include: MAP_INCLUDES,
  });
}

export async function fetchMapsByPlots(plotIds: string[]): Promise<MapModel[]> {
  if (plotIds.length === 0) return [];

  return MapModel.findAll({
    attributes: ['id', 'name', 'style_url', 'created_at', 'updated_at'],
    include: [
      {
        model: Plot,
        through: { attributes: [] },
        where: { id: { [Op.in]: plotIds } },
        attributes: ['id', 'name', 'plot_type', 'created_at', 'updated_at'],
        required: true,
      },
      {
        model: MapDatalayer,
        as: 'MapDatalayers',
        attributes: ['key', 'datalayer_id', 'configuration'],
        required: false,
        include: [
          {
            model: DataLayer,
            attributes: ['id', 'name', 'created_at', 'updated_at'],
            required: false,
          },
        ],
      },
      {
        model: Municipality,
        as: 'Municipalities',
        through: { attributes: [] },
        attributes: ['id', 'name'],
      },
      {
        model: Report,
        as: 'Reports',
        attributes: [
          'id',
          'name',
          'layers',
          'plots',
          'created_at',
          'updated_at',
        ],
      },
    ],
  });
}
