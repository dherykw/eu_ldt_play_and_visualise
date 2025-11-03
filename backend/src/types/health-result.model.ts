// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Victor J. Ruiperez
 *   Anthony Leon |NUNSYS
 *   Anthony Leon
 */
import { HealthStatus } from './health-status.enum.js';
import { HealthCheck } from './health-check.model.js';

export interface HealthResult {
  status: HealthStatus;
  checks: HealthCheck[];
}
