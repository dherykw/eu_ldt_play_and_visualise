// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Victor J. Ruiperez
 *   Anthony Leon |NUNSYS
 *   Anthony Leon
 */
import os from 'node:os';
import checkDiskSpace from 'check-disk-space';
import { HealthCheck } from '../types/health-check.model.js';
import { HealthStatus } from '../types/health-status.enum.js';
import { sequelize } from '../config/db.js';

export async function databaseCheck(): Promise<HealthCheck> {
  try {
    await sequelize.authenticate();
    return {
      name: 'Database',
      status: HealthStatus.HEALTHY,
    };
  } catch {
    return {
      name: 'Database',
      status: HealthStatus.UNHEALTHY,
    };
  }
}

export async function diskCheck(): Promise<HealthCheck> {
  try {
    const path = os.platform() === 'win32' ? 'C:/' : '/';
    const diskSpace = await checkDiskSpace(path);
    const { free, size } = diskSpace;
    const usedPercentage = ((size - free) / size) * 100;
    const limit = process.env.DISK_LIMIT ? +process.env.DISK_LIMIT : 90;
    let status = HealthStatus.HEALTHY;

    if (usedPercentage > limit) status = HealthStatus.UNHEALTHY;
    else if (usedPercentage > limit - 10) status = HealthStatus.DEGRADED;

    return { name: 'Disk', status };
  } catch {
    return { name: 'Disk', status: HealthStatus.UNHEALTHY };
  }
}

export function cpuLoadCheck(): HealthCheck {
  try {
    const usedPercentage = os.loadavg()[0];
    const limit = process.env.CPU_LIMIT ? +process.env.CPU_LIMIT : 90;
    let status = HealthStatus.HEALTHY;
    if (usedPercentage > limit) status = HealthStatus.UNHEALTHY;
    else if (usedPercentage > limit - 10) status = HealthStatus.DEGRADED;
    return { name: 'CPU', status };
  } catch {
    return { name: 'CPU ', status: HealthStatus.UNHEALTHY };
  }
}

export function memoryLoadCheck(): HealthCheck {
  try {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedPercentage = ((totalMem - freeMem) / totalMem) * 100;
    const limit = process.env.MEMORY_LIMIT ? +process.env.MEMORY_LIMIT : 90;
    let status = HealthStatus.HEALTHY;
    if (usedPercentage > limit) status = HealthStatus.UNHEALTHY;
    else if (usedPercentage > limit - 10) status = HealthStatus.DEGRADED;
    return { name: 'Memory', status };
  } catch {
    return { name: 'Memory', status: HealthStatus.UNHEALTHY };
  }
}

export function evaluateStatus(checks: HealthCheck[]) {
  const statuses = new Set(checks.map((c) => c.status));
  if (statuses.has(HealthStatus.UNHEALTHY)) return HealthStatus.UNHEALTHY;
  if (statuses.has(HealthStatus.DEGRADED)) return HealthStatus.DEGRADED;
  return HealthStatus.HEALTHY;
}
