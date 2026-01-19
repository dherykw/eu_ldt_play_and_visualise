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
import {
  MapDatalayerData,
  MapPlotData,
  MapResponseData,
  ReportResponseData,
  ReportWithMapResponse,
} from '../types/report.types.js';

interface ReportSetup extends Partial<ReportAttributes> {
  dataValues?: Partial<ReportAttributes>;
  map?: Map & { dataValues?: Record<string, unknown> };
}

export function toReportResponse(
  report: ReportSetup,
  instanceCount: number = 0
): ReportResponseData {
  return {
    id: (report?.dataValues?.id ?? report?.id) as string,
    name: (report?.dataValues?.name ?? report?.name) as string,
    description: (report?.dataValues?.description ??
      report?.description) as string,
    map_id: (report?.dataValues?.map_id ?? report?.map_id) as string,
    owner: (report?.dataValues?.owner_id ?? report?.owner_id) as string,
    scope: (report?.dataValues?.scope ??
      report?.scope) as ReportAttributes['scope'],
    layers: report?.dataValues?.layers ?? report?.layers ?? [],
    plots: report?.dataValues?.plots ?? report?.plots ?? [],
    frecuency: (report?.dataValues?.frecuency ?? report?.frecuency) as string,
    instances: instanceCount,
    next_run: report?.dataValues?.next_run ?? report?.next_run ?? null,
    createdAt: (report?.dataValues?.created_at ?? report?.created_at) as Date,
    updatedAt: (report?.dataValues?.updated_at ?? report?.updated_at) as Date,
  };
}

export function toReportWithMapResponse(
  report: ReportSetup,
  mapDatalayers: MapDatalayerData[],
  mapPlots: MapPlotData[]
): ReportWithMapResponse {
  const reportResponse = toReportResponse(report);
  const mapResponse: MapResponseData = {
    ...report?.map?.dataValues,
    layers: mapDatalayers,
    plots: mapPlots,
  };
  return {
    ...reportResponse,
    map: mapResponse,
  };
}
