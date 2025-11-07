import { ReportListResponse } from '../types/report.types.js';

export function toReportResponse(report: any): ReportListResponse {
  return {
    id: report?.dataValues?.id ?? report?.id,
    name: report?.dataValues?.name ?? report?.name,
    description: report?.dataValues?.description ?? report?.description,
    owner: report?.dataValues?.owner_id ?? report?.owner_id,
    scope: report?.dataValues?.scope ?? report?.scope,
    layers: report?.dataValues?.layers ?? report?.layers ?? [],
    plots: report?.dataValues?.plots ?? report?.plots ?? [],
    frecuency: report?.dataValues?.frecuency ?? report?.frecuency,
  };
}
