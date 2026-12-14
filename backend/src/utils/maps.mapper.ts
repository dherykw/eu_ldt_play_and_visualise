// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { canWriteMunicipalMap } from '../tenancy/context.js';
import { MapLayersPlots, MapScope } from '../types/map.types';
import { AccessTypeEnum, hasAccessToRecord } from './access.utils.js';

export interface Municipality {
  id: string;
  name: string;
  geographicalBoundary: {
    minLatitude: number;
    minLongitude: number;
    maxLatitude: number;
    maxLongitude: number;
  };
}

export interface MapResponse {
  id: string;
  name: string;
  owner: string;
  scope: MapScope;
  description: string;
  style_url: string;
  style_url_name?: string;
  map_image: string;
  municipalities: Municipality[];
  layers: MapLayersPlots[];
  plots: MapLayersPlots[];
  actions: {
    readOnly: boolean;
    reports: boolean;
  };
  restricted_read?: string[];
  restricted_write?: string[];
}

export function toMapResponse(
  map: any,
  opts?: { dlRows?: any[]; plotRows?: any[] }
): MapResponse {
  const layers: MapLayersPlots[] = opts?.dlRows
    ? opts.dlRows
        .filter((r) => r?.DataLayers?.id)
        .map((r) => ({
          id: r.DataLayers.id,
          layerId: r?.DataLayers?.map_datalayer?.id,
          configuration: r.DataLayers.map_datalayer?.configuration ?? {},
        }))
    : ((map?.dataValues?.DataLayers ?? []) as any[]).map((dl) => ({
        id: dl?.dataValues?.id ?? dl?.id,
        layerId: dl?.dataValues?.map_datalayer?.id,
        configuration:
          dl?.dataValues?.map_datalayer?.dataValues?.configuration ??
          dl?.dataValues?.map_datalayer?.configuration ??
          dl?.map_datalayer?.configuration ??
          dl?.dataValues?.configuration ??
          dl?.configuration ??
          {},
      }));

  const plots: MapLayersPlots[] = opts?.plotRows
  ? opts.plotRows
      .filter((r) => r?.Plots?.id)
      .map((r) => ({
        id: r.Plots.id,
        configuration: {
          ...(r.Plots.map_plot?.configuration ?? {}),
          ...(r.Plots.configuration?.hasBatch !== undefined && {
            hasBatch: r.Plots.configuration.hasBatch,
          }),
        },
      }))
  : ((map?.dataValues?.Plots ?? []) as any[]).map((p) => ({
      id: p?.dataValues?.id ?? p?.id,
      configuration: {
        ...(p?.dataValues?.map_plot?.dataValues?.configuration ??
          p?.dataValues?.map_plot?.configuration ??
          p?.map_plot?.configuration ??
          {}),
        ...(( p?.dataValues?.configuration?.hasBatch ??
              p?.configuration?.hasBatch) !== undefined && {
          hasBatch:
            p?.dataValues?.configuration?.hasBatch ??
            p?.configuration?.hasBatch,
        }),
      },
    }));

  const municipalities: Municipality[] = map?.dataValues?.Municipalities?.map(
    (mun: any) => ({
      id: mun.dataValues.id,
      name: mun.dataValues.name,
      geographicalBoundary: {
        minLatitude: mun.dataValues.minLatitude,
        minLongitude: mun.dataValues.minLongitude,
        maxLatitude: mun.dataValues.maxLatitude,
        maxLongitude: mun.dataValues.maxLongitude,
      },
    })
  );

  const restrictedRead =
    map?.dataValues?.restricted_read ?? map?.restricted_read;
  const restrictedWrite =
    map?.dataValues?.restricted_write ?? map?.restricted_write;

  return {
    id: map?.dataValues?.id ?? map?.id,
    name: map?.dataValues?.name ?? map?.name,
    owner: map?.dataValues?.owner_id ?? map?.owner_id,
    scope: map?.dataValues?.scope_type ?? map?.scope_type,
    description: map?.dataValues?.description ?? map?.description,
    style_url: map?.dataValues?.style_url ?? map?.style_url,
    style_url_name:
      map?.dataValues?.styleDataLayer?.name ?? map?.styleDataLayer?.name,
    map_image: map?.dataValues?.map_image ?? map?.map_image,
    ...(restrictedRead != null && { restricted_read: restrictedRead }),
    ...(restrictedWrite != null && { restricted_write: restrictedWrite }),
    municipalities,
    layers,
    plots,
    actions: {
      readOnly: false,
      reports: true,
    },
  };
}

export function toMapListResponse(
  map: any,
  userId: string | null,
  userRoles: string[],
  permissions: string[],
  reportAction: boolean,
  opts?: { dlRows?: any[]; plotRows?: any[] }
): Omit<MapResponse, 'owner'> {
  const response = toMapResponse(map, opts);

  const hasWriteAccess = hasAccessToRecord(
    AccessTypeEnum.WRITE,
    {
      owner: response.owner,
      scope: response.scope,
      restricted_read: response.restricted_read,
      restricted_write: response.restricted_write,
    },
    { id: userId, roles: userRoles, permissions }
  );

  response.actions.readOnly = !hasWriteAccess || !canWriteMunicipalMap(response.municipalities);
  response.actions.reports = reportAction;

  const { owner, restricted_read, restricted_write, ...responseWithoutOwner } =
    response;
  return responseWithoutOwner;
}
