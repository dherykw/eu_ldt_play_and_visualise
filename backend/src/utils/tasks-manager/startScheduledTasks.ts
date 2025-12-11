// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { ILogger } from './createLogger.js';
import { getLeaderElector } from './startLeaderElection.js';
import { Role } from './LeaderElector.js';
import { executeScheduledInstanceGeneration } from '../reportGenerationTask.js';

export interface ScheduledTaskConfig {
  taskIntervalSeconds: number;
  task: () => Promise<{ nextIntervalSeconds: number; error: string | null }>;
}

export const INITIAL_TASK_INTERVAL_SECONDS = 10;
export const MAX_TASK_INTERVAL_SECONDS = 30;

let taskTimeout: NodeJS.Timeout | null = null;

const getScheduledTasks = (logger: ILogger): ScheduledTaskConfig => ({
  taskIntervalSeconds: INITIAL_TASK_INTERVAL_SECONDS,
  task: async () => {
    return executeScheduledInstanceGeneration(logger);
  },
});

export const startScheduledTasks = (logger: ILogger): void => {
  const { taskIntervalSeconds, task } = getScheduledTasks(logger);
  let currentIntervalMs = taskIntervalSeconds * 1000;

  const scheduleNextTask = (): void => {
    // Recursively schedule timers
    taskTimeout = setTimeout(() => {
      (async () => {
        const elector = getLeaderElector();
        const role = elector.getRole();

        if (role === Role.LEADER) {
          const { nextIntervalSeconds } = await task();
          currentIntervalMs = nextIntervalSeconds * 1000;
        }
      })()
        .catch((error) => {
          logger.error('Unhandled error in scheduled task', error);
        })
        .finally(() => {
          scheduleNextTask();
        });
    }, currentIntervalMs);
  };

  scheduleNextTask();
};

export const stopScheduledTasks = (): void => {
  if (taskTimeout) {
    clearTimeout(taskTimeout);
    taskTimeout = null;
  }
};
