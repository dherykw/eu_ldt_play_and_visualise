// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { ClientConfig } from 'pg';
import { LeaderElector } from './LeaderElector.js';
import { ILogger } from './createLogger.js';
import { createPostgresLockProvider } from './pgLockAndListen.js';

const ADVISORY_LOCK_KEY = '1234567890';
const FOLLOWER_RETRY_INTERVAL_MS = 5000;

export interface LeaderElectionDependencies {
  logger: ILogger;
  lockProvider: typeof createPostgresLockProvider;
  LeaderElectorImpl: typeof LeaderElector;
}

let electorInstance: LeaderElector | null = null;

export const getLeaderElector = (): LeaderElector => {
  if (!electorInstance) {
    throw new Error('LeaderElector has not been initialized.');
  }
  return electorInstance;
};

export const startLeaderElection = (
  deps: LeaderElectionDependencies,
  dbConfig: ClientConfig
): void => {
  const { logger, lockProvider, LeaderElectorImpl } = deps;

  electorInstance = new LeaderElectorImpl(
    {
      logger,
      lockProvider: lockProvider(dbConfig, logger),
    },
    {
      lockKey: ADVISORY_LOCK_KEY,
      followerIntervalMs: FOLLOWER_RETRY_INTERVAL_MS,
    }
  );

  electorInstance.start();
};

export const stopLeaderElection = async (): Promise<void> => {
  if (electorInstance) {
    await electorInstance.stop();
    electorInstance = null;
  }
};
