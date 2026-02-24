// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { ILogger } from './createLogger.js';
import { ILock, ILockProvider } from './pgLockAndListen.js';

interface LeaderElectorDependencies {
  logger: ILogger;
  lockProvider: ILockProvider;
}

interface LeaderElectorConfig {
  lockKey: string;
  followerIntervalMs: number;
}

export enum Role {
  IDLE,
  LEADER,
  FOLLOWER,
}

export class LeaderElector {
  private role: Role = Role.IDLE;

  private activeLock: ILock | null = null;

  private followerIntervalId: ReturnType<typeof setInterval> | null = null;

  private isStopped = false;

  private readonly deps: LeaderElectorDependencies;

  private readonly config: LeaderElectorConfig;

  constructor(
    dependencies: LeaderElectorDependencies,
    config: LeaderElectorConfig
  ) {
    this.deps = dependencies;
    this.config = config;
  }

  public start(): void {
    this.isStopped = false;
    this.deps.logger.info('Leader Elector starting...');
    this.attemptToBecomeLeader();
  }

  public async stop(): Promise<void> {
    this.isStopped = true;
    this.deps.logger.info('Leader Elector stopping...');
    if (this.followerIntervalId) {
      clearInterval(this.followerIntervalId);
      this.followerIntervalId = null;
    }
    await this.cleanUpLeaderState();
    this.role = Role.IDLE;
    this.deps.logger.info('Leader Elector stopped.');
  }

  private async attemptToBecomeLeader(): Promise<void> {
    if (this.isStopped || this.role === Role.LEADER) return;

    const wasFollower = this.role === Role.FOLLOWER;

    const lock = await this.deps.lockProvider.tryAcquire(this.config.lockKey);
    if (this.isStopped) {
      await lock?.release();
      return;
    }

    if (lock) {
      this.becomeLeader(lock);
      this.deps.logger.info('Role is now LEADER.');
    } else {
      this.becomeFollower();
      if (!wasFollower) {
        this.deps.logger.info(
          `Role is now FOLLOWER. Will retry in ${this.config.followerIntervalMs}ms.`
        );
      }
    }
  }

  private becomeLeader(lock: ILock): void {
    this.role = Role.LEADER;
    this.activeLock = lock;

    if ('setConnectionLostCallback' in lock) {
      (lock as any).setConnectionLostCallback(() => {
        this.deps.logger.info(
          'Lost database connection. Transitioning from LEADER to FOLLOWER.'
        );
        this.activeLock = null;
        this.becomeFollower();
      });
    }
  }

  private becomeFollower(): void {
    this.role = Role.FOLLOWER;

    if (this.followerIntervalId) clearInterval(this.followerIntervalId);

    this.followerIntervalId = setInterval(
      () => this.attemptToBecomeLeader(),
      this.config.followerIntervalMs
    );
  }

  private async cleanUpLeaderState(): Promise<void> {
    if (this.activeLock) {
      await this.activeLock.release();
      this.activeLock = null;
    }
    this.deps.logger.info('LEADER state cleaned up.');
  }

  public getRole(): Role {
    return this.role;
  }
}
