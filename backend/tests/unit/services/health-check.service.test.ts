// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Anthony Leon
 */
import os from 'node:os';
import { describe, expect, test, vi } from 'vitest';
import * as checkDiskSpace from 'check-disk-space';
import { sequelize } from '../../../src/config/db';
import {
  cpuLoadCheck,
  databaseCheck,
  diskCheck,
  evaluateStatus,
  memoryLoadCheck,
} from '../../../src/services/health-check.service';
import { HealthStatus } from '../../../src/types/health-status.enum';

vi.mock('check-disk-space');

vi.mock('../../../src/config/db', () => ({
  sequelize: {
    authenticate: vi.fn(),
  },
}));

describe('HealthCheckService', () => {
  describe('databaseCheck', () => {
    test('should return HEALTHY status if database is reachable', async () => {
      const result = await databaseCheck();
      expect(result.status).toEqual(HealthStatus.HEALTHY);
    });

    test('should return UNHEALTHY status if database is unreachable', async () => {
      sequelize.authenticate = vi.fn(() =>
        Promise.reject(new Error('Database unreachable'))
      );

      const result = await databaseCheck();
      expect(result.status).toEqual(HealthStatus.UNHEALTHY);
    });
  });

  describe('diskCheck', () => {
    test('should return HEALTHY status if disk usage is below limit (linux)', async () => {
      os.platform = vi.fn().mockReturnValueOnce('linux');

      const spy = vi.spyOn(checkDiskSpace, 'default').mockResolvedValue({
        free: 900,
        size: 1000,
        diskPath: '',
      });

      process.env.DISK_LIMIT = '50';

      const result = await diskCheck();
      expect(result.status).toBe(HealthStatus.HEALTHY);
      expect(spy).toHaveBeenCalledWith('/');
    });

    test('should return HEALTHY status if disk usage is below limit (windows)', async () => {
      os.platform = vi.fn().mockReturnValueOnce('win32');

      const spy = vi.spyOn(checkDiskSpace, 'default').mockResolvedValue({
        free: 900,
        size: 1000,
        diskPath: '',
      });

      process.env.DISK_LIMIT = '50';

      const result = await diskCheck();
      expect(result.status).toBe(HealthStatus.HEALTHY);
      expect(spy).toHaveBeenCalledWith('C:/');
    });

    test('should return UNHEALTHY status if disk usage exceeds limit', async () => {
      os.platform = vi.fn().mockReturnValueOnce('linux');
      vi.spyOn(checkDiskSpace, 'default').mockResolvedValue({
        free: 10,
        size: 1000,
        diskPath: '',
      });

      process.env.DISK_LIMIT = '50';

      const result = await diskCheck();
      expect(result.status).toBe(HealthStatus.UNHEALTHY);
    });

    test('should return DEGRADED status if disk usage is close to the limit', async () => {
      os.platform = vi.fn().mockReturnValueOnce('linux');
      vi.spyOn(checkDiskSpace, 'default').mockResolvedValue({
        free: 550,
        size: 1000,
        diskPath: '',
      });

      process.env.DISK_LIMIT = '50';

      const result = await diskCheck();
      expect(result.status).toBe(HealthStatus.DEGRADED);
    });

    test('should return UNHEALTHY if disk check fails', async () => {
      vi.spyOn(checkDiskSpace, 'default').mockRejectedValue(new Error('Error'));

      const result = await diskCheck();

      expect(result.status).toBe(HealthStatus.UNHEALTHY);
    });
  });

  describe('cpuLoadCheck', () => {
    test('should return HEALTHY status if CPU load is below the limit', () => {
      os.loadavg = vi.fn().mockReturnValueOnce([10]);

      process.env.CPU_LIMIT = '90';

      const result = cpuLoadCheck();
      expect(result.status).toBe(HealthStatus.HEALTHY);
    });

    test('should return UNHEALTHY status if CPU load exceeds the limit', () => {
      os.loadavg = vi.fn().mockReturnValueOnce([95]);

      process.env.CPU_LIMIT = '90';

      const result = cpuLoadCheck();
      expect(result.status).toBe(HealthStatus.UNHEALTHY);
    });

    test('should return DEGRADED status if CPU load is close to the limit', () => {
      os.loadavg = vi.fn().mockReturnValueOnce([85]);

      process.env.CPU_LIMIT = '90';

      const result = cpuLoadCheck();
      expect(result.status).toBe(HealthStatus.DEGRADED);
    });

    test('should return UNHEALTHY if disk check fails', async () => {
      os.loadavg = vi.fn(() => {
        throw new Error('Error');
      });

      const result = cpuLoadCheck();

      expect(result.status).toBe(HealthStatus.UNHEALTHY);
    });
  });

  describe('memoryLoadCheck', () => {
    test('should return HEALTHY status if memory usage is below the limit', () => {
      os.totalmem = vi.fn().mockReturnValueOnce(1000);
      os.freemem = vi.fn().mockReturnValueOnce(900);

      process.env.MEMORY_LIMIT = '90';

      const result = memoryLoadCheck();
      expect(result.status).toBe(HealthStatus.HEALTHY);
    });

    test('should return UNHEALTHY status if memory usage exceeds the limit', () => {
      os.totalmem = vi.fn().mockReturnValueOnce(1000);
      os.freemem = vi.fn().mockReturnValueOnce(50);

      process.env.MEMORY_LIMIT = '90';

      const result = memoryLoadCheck();
      expect(result.status).toBe(HealthStatus.UNHEALTHY);
    });

    test('should return DEGRADED status if memory usage is close to the limit', () => {
      os.totalmem = vi.fn().mockReturnValueOnce(1000);
      os.freemem = vi.fn().mockReturnValueOnce(100);

      process.env.MEMORY_LIMIT = '90';

      const result = memoryLoadCheck();
      expect(result.status).toBe(HealthStatus.DEGRADED);
    });

    test('should return UNHEALTHY if memory usage fails', async () => {
      os.totalmem = vi.fn(() => {
        throw new Error('Error');
      });

      const result = memoryLoadCheck();

      expect(result.status).toBe(HealthStatus.UNHEALTHY);
    });
  });

  describe('evaluateStatus', () => {
    test('should return UNHEALTHY if any check is UNHEALTHY', () => {
      const result = evaluateStatus([
        { name: 'Database', status: HealthStatus.HEALTHY },
        { name: 'Disk', status: HealthStatus.UNHEALTHY },
        { name: 'CPU', status: HealthStatus.HEALTHY },
      ]);
      expect(result).toBe(HealthStatus.UNHEALTHY);
    });

    test('should return DEGRADED if any check is DEGRADED', () => {
      const result = evaluateStatus([
        { name: 'Database', status: HealthStatus.HEALTHY },
        { name: 'Disk', status: HealthStatus.DEGRADED },
        { name: 'CPU', status: HealthStatus.HEALTHY },
      ]);
      expect(result).toBe(HealthStatus.DEGRADED);
    });

    test('should return HEALTHY if all checks are HEALTHY', () => {
      const result = evaluateStatus([
        { name: 'Database', status: HealthStatus.HEALTHY },
        { name: 'Disk', status: HealthStatus.HEALTHY },
        { name: 'CPU', status: HealthStatus.HEALTHY },
      ]);
      expect(result).toBe(HealthStatus.HEALTHY);
    });
  });
});
