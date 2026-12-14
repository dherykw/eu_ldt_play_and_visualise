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
let running: Promise<void> | null = null;
let started = false;

const getScheduledTasks = (logger: ILogger, municipalities?: string[]): ScheduledTaskConfig => ({
  taskIntervalSeconds: INITIAL_TASK_INTERVAL_SECONDS,
  task: async () => {
    return executeScheduledInstanceGeneration(logger, municipalities);
  },
});

export const startScheduledTasks = (logger: ILogger, municipalities?: string[]): void => {
  if (started) return;
  started = true;
  const { taskIntervalSeconds, task } = getScheduledTasks(logger, municipalities);
  let currentIntervalMs = taskIntervalSeconds * 1000;

  const scheduleNextTask = (): void => {
    // Recursively schedule timers
    taskTimeout = setTimeout(() => {
      taskTimeout = null;
      running = (async () => {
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
          running = null;
          if (started) scheduleNextTask();
        });
    }, currentIntervalMs);
  };

  scheduleNextTask();
};

export const stopScheduledTasks = async (): Promise<void> => {
  started = false;
  if (taskTimeout) {
    clearTimeout(taskTimeout);
    taskTimeout = null;
  }
  await running;
};
