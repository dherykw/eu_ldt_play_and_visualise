import { HealthStatus } from './health-status.enum.ts';

export interface HealthCheck {
  name: string;
  status: HealthStatus;
}
