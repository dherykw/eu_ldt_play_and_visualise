// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { ReportInstance, ReportData } from '../types/instance.types.js';
import { DocumentResponse } from '../types/document.types.js';

export function toReportInstance(instance: {
  id: string;
  created_at: Date;
  report_id: string;
  report?: {
    id: string;
    name: string;
    owner_id: string;
    scope: string;
    map_id: string;
    map?: {
      name: string;
    };
  };
  document?: {
    id: string;
    content: Buffer;
    created_at: Date;
  };
}): ReportInstance {
  const result: ReportInstance = {
    id: instance.id,
    created_at: instance.created_at,
    report_id: instance.report_id,
  };

  if (instance.report) {
    result.report = {
      id: instance.report.id,
      name: instance.report.name,
      owner_id: instance.report.owner_id,
      scope: instance.report.scope as any,
      map_id: instance.report.map_id,
    } as ReportData;

    if (instance.report.map) {
      result.report.map = {
        name: instance.report.map.name,
      };
    }
  }

  if (instance.document) {
    result.document = {
      id: instance.document.id,
      created_at: instance.document.created_at,
      content: instance.document.content,
    } as DocumentResponse;
  }

  return result;
}
