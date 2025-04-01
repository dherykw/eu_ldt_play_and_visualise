import { HealthStatus } from './health-status.enum.ts';
import { HealthCheck } from './health-check.model.ts';

export interface HealthResult {
  status: HealthStatus;
  checks: HealthCheck[];
}
