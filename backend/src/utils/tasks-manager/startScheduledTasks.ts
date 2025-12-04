// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { ILogger } from './createLogger.js';
import { getLeaderElector } from './startLeaderElection.js';
import { Role } from './LeaderElector.js';

export interface PeriodicTaskConfig {
  taskIntervalSeconds: number;
  task: () => Promise<{ nextIntervalSeconds: number; error: string | null }>;
}

export const INITIAL_TASK_INTERVAL_SECONDS = 1 * 60; // 1 minute
export const MAX_TASK_INTERVAL_SECONDS = 5 * 60; // 5 minutes

let taskTimeout: NodeJS.Timeout | null = null;

const getScheduledTasks = (logger: ILogger): PeriodicTaskConfig => ({
  taskIntervalSeconds: INITIAL_TASK_INTERVAL_SECONDS,
  task: async () => {
    logger.info('Add new scheduled task');
    return { nextIntervalSeconds: MAX_TASK_INTERVAL_SECONDS, error: null };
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

export const stopPeriodicTasks = (): void => {
  if (taskTimeout) {
    clearTimeout(taskTimeout);
    taskTimeout = null;
  }
};
