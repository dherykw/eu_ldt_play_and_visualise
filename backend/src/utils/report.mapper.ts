// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import {
  ReportResponseData,
  ReportWithMapResponse,
} from '../types/report.types.js';

export function toReportResponse(report: any): ReportResponseData {
  return {
    id: report?.dataValues?.id ?? report?.id,
    name: report?.dataValues?.name ?? report?.name,
    description: report?.dataValues?.description ?? report?.description,
    owner: report?.dataValues?.owner_id ?? report?.owner_id,
    scope: report?.dataValues?.scope ?? report?.scope,
    layers: report?.dataValues?.layers ?? report?.layers ?? [],
    plots: report?.dataValues?.plots ?? report?.plots ?? [],
    frecuency: report?.dataValues?.frecuency ?? report?.frecuency,
    instances: report?.dataValues?.instances ?? report?.instances ?? 0,
  };
}

export function toReportWithMapResponse(report: any): ReportWithMapResponse {
  const reportResponse = toReportResponse(report);
  return {
    ...reportResponse,
    map: report?.dataValues?.map ?? report?.map,
  };
}
