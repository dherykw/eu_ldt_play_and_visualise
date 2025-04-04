import { HealthStatus } from './health-status.enum';

export interface HealthCheck {
  name: string;
  status: HealthStatus;
}
