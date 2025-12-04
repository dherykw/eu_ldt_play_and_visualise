// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DocumentResponse } from './document.types.js';
import { ReportResponseData } from './report.types.js';

export interface InstanceCreationData {
  report_id: string;
}

export interface InstanceResponse {
  id: string;
  created_at: Date;
  report_id: string;
}

export interface InstanceWithRelationsResponse extends InstanceResponse {
  report?: ReportResponseData;
  document?: DocumentResponse;
}
