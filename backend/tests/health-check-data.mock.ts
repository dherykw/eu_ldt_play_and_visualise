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
