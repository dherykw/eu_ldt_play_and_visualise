import { HealthStatus } from './health-status.enum.js';
import { HealthCheck } from './health-check.model.js';

export interface HealthResult {
  status: HealthStatus;
  checks: HealthCheck[];
}
