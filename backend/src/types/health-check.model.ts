import { HealthStatus } from './health-status.enum.js';

export interface HealthCheck {
  name: string;
  status: HealthStatus;
}
