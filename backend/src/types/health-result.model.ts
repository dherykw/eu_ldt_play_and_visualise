import { HealthStatus } from './health-status.enum';
import { HealthCheck } from './health-check.model';

export interface HealthResult {
  status: HealthStatus;
  checks: HealthCheck[];
}
