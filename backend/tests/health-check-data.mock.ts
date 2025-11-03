// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Anthony Leon
 */
import { HealthStatus } from '../src/types/health-status.enum';

export const databaseCheckMockData = {
  name: 'Database',
  status: HealthStatus.HEALTHY,
};

export const diskCheckMockData = {
  name: 'Disk',
  status: HealthStatus.HEALTHY,
};

export const cpuLoadCheckMockData = {
  name: 'CPU',
  status: HealthStatus.HEALTHY,
};

export const memoryLoadCheckMockData = {
  name: 'Memory',
  status: HealthStatus.HEALTHY,
};
