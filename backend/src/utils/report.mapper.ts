import { ReportListResponse, ReportInstance } from '../types/report.types.js';

export function toReportResponse(
  report: any,
  opts?: { instances?: ReportInstance[] }
): ReportListResponse {
  const instances: ReportInstance[] = opts?.instances ?? [];

  return {
    id: report?.dataValues?.id ?? report?.id,
    name: report?.dataValues?.name ?? report?.name,
    description: report?.dataValues?.description ?? report?.description,
    owner: report?.dataValues?.owner_id ?? report?.owner_id,
    map: report?.dataValues?.map_id ?? report?.map_id,
    recurrence: report?.dataValues?.recurrence ?? report?.recurrence,
    template: report?.dataValues?.template ?? report?.template,
    instances,
  };
}
