// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import type { Map } from '../models/map.model.js';
import type { ReportAttributes } from '../models/report.model.js';
import { MapScope } from '../types/map.types.js';
import { ReportResponseData } from '../types/report.types.js';
import { MapResponse } from './maps.mapper.js';
import { AccessTypeEnum, hasAccessToRecord } from './access.utils.js';

interface ReportSetup extends Partial<ReportAttributes> {
  dataValues?: Partial<ReportAttributes>;
  map?: Map & { dataValues?: Record<string, unknown> };
}

export function toReportResponse(
  report: ReportSetup,
  instanceCount: number = 0,
  mapData?: MapResponse
): ReportResponseData {
  const data = report?.dataValues ?? report ?? {};
  const restrictedRead = data.restricted_read;
  const restrictedWrite = data.restricted_write;
  
  const baseResponse = {
    id: data.id as string,
    name: data.name as string,
    description: data.description as string,
    map_id: data.map_id as string,
    owner: data.owner_id as string,
    scope: data.scope as ReportAttributes['scope'],
    layers: data.layers ?? [],
    plots: data.plots ?? [],
    ...(restrictedRead != null && { restricted_read: restrictedRead }),
    ...(restrictedWrite != null && { restricted_write: restrictedWrite }),
    frecuency: data.frecuency as string,
    instances: instanceCount,
    next_run: data.next_run ?? null,
    createdAt: data.created_at as Date,
    updatedAt: data.updated_at as Date,
  };

  if (mapData) {
    return {
      ...baseResponse,
      map: {
        name: mapData.name,
        scope: mapData.scope,
        map_image: mapData.map_image,
        layers:
          mapData.layers.map((layer) => ({
            layerId: layer.layerId!,
            configuration: layer.configuration,
          })) ?? [],
        plots:
          mapData.plots.map((plot) => ({
            id: plot.id,
            configuration: plot.configuration,
          })) ?? [],
      },
    };
  }

  if (report?.map?.dataValues || report?.map) {
    const mapData = report?.map?.dataValues ?? report?.map;
    return {
      ...baseResponse,
      map: {
        name: mapData.name,
        scope: mapData.scope_type as MapScope,
      },
    };
  }

  return baseResponse;
}

export function toReportResponseWithActions(
  report: ReportSetup,
  userId: string | null,
  userRoles: string[],
  permissions: string[],
  instanceCount: number = 0,
  mapData?: MapResponse
): Omit<ReportResponseData, 'owner'> {
  const response = toReportResponse(report, instanceCount, mapData);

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

  response.actions = {
    readOnly: !hasWriteAccess,
  };

  const { owner, restricted_read, restricted_write, ...responseWithoutOwner } = response;
  return responseWithoutOwner;
}
