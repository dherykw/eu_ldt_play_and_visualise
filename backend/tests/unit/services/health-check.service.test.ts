import os from 'os';
import diskusage from 'diskusage';
import { sequelize } from '../../../src/config/db';
import {
  cpuLoadCheck,
  databaseCheck,
  diskCheck, evaluateStatus, memoryLoadCheck,
} from '../../../src/services/health-check.service';
import { HealthStatus } from '../../../src/types/health-status.enum';

jest.mock('os');
jest.mock('diskusage');
jest.mock('../../../src/config/db', () => ({
  sequelize: {
    authenticate: jest.fn(),
  },
}));

describe('HealthCheckService', () => {
  describe('databaseCheck', () => {
    test('should return HEALTHY status if database is reachable', async () => {
      const result = await databaseCheck();
      expect(result.status).toEqual(HealthStatus.HEALTHY);
    });

    test('should return UNHEALTHY status if database is unreachable', async () => {
      sequelize.authenticate = jest.fn(() =>
        Promise.reject(new Error('Database unreachable'))
      );

      const result = await databaseCheck();
      expect(result.status).toEqual(HealthStatus.UNHEALTHY);
    });
  });

  describe('diskCheck', () => {
    test('should return HEALTHY status if disk usage is below limit', () => {
      os.platform = jest.fn().mockReturnValueOnce('linux');
      diskusage.checkSync = jest
        .fn()
        .mockReturnValueOnce({ free: 900, total: 1000 });

      process.env.DISK_LIMIT = '50';

      const result = diskCheck();
      expect(result.status).toBe(HealthStatus.HEALTHY);
    });

    test('should return UNHEALTHY status if disk usage exceeds limit', () => {
      os.platform = jest.fn().mockReturnValueOnce('linux');
      diskusage.checkSync = jest
        .fn()
        .mockReturnValueOnce({ free: 100, total: 1000 });

      process.env.DISK_LIMIT = '50';

      const result = diskCheck();
      expect(result.status).toBe(HealthStatus.UNHEALTHY);
    });

    test('should return DEGRADED status if disk usage is close to the limit', () => {
      os.platform = jest.fn().mockReturnValueOnce('linux');
      diskusage.checkSync = jest
        .fn()
        .mockReturnValueOnce({ free: 550, total: 1000 });

      process.env.DISK_LIMIT = '50';

      const result = diskCheck();
      expect(result.status).toBe(HealthStatus.DEGRADED);
    });
  });

  describe('cpuLoadCheck', () => {
    test('should return HEALTHY status if CPU load is below the limit', () => {
      os.loadavg = jest.fn().mockReturnValueOnce([10]);

      process.env.CPU_LIMIT = '90';

      const result = cpuLoadCheck();
      expect(result.status).toBe(HealthStatus.HEALTHY);
    });

    test('should return UNHEALTHY status if CPU load exceeds the limit', () => {
      os.loadavg = jest.fn().mockReturnValueOnce([95]);

      process.env.CPU_LIMIT = '90';

      const result = cpuLoadCheck();
      expect(result.status).toBe(HealthStatus.UNHEALTHY);
    });

    test('should return DEGRADED status if CPU load is close to the limit', () => {
      os.loadavg = jest.fn().mockReturnValueOnce([85]);

      process.env.CPU_LIMIT = '90';

      const result = cpuLoadCheck();
      expect(result.status).toBe(HealthStatus.DEGRADED);
    });
  });

  describe('memoryLoadCheck', () => {
    test('should return HEALTHY status if memory usage is below the limit', () => {
      os.totalmem = jest.fn().mockReturnValueOnce(1000);
      os.freemem = jest.fn().mockReturnValueOnce(900);

      process.env.MEMORY_LIMIT = '90';

      const result = memoryLoadCheck();
      expect(result.status).toBe(HealthStatus.HEALTHY);
    });

    test('should return UNHEALTHY status if memory usage exceeds the limit', () => {
      os.totalmem = jest.fn().mockReturnValueOnce(1000);
      os.freemem = jest.fn().mockReturnValueOnce(50);

      process.env.MEMORY_LIMIT = '90';

      const result = memoryLoadCheck();
      expect(result.status).toBe(HealthStatus.UNHEALTHY);
    });

    test('should return DEGRADED status if memory usage is close to the limit', () => {
      os.totalmem = jest.fn().mockReturnValueOnce(1000);
      os.freemem = jest.fn().mockReturnValueOnce(100);

      process.env.MEMORY_LIMIT = '90';

      const result = memoryLoadCheck();
      expect(result.status).toBe(HealthStatus.DEGRADED);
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
