// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  LeaderElector,
  Role,
} from '../../../../src/utils/tasks-manager/LeaderElector.js';
import { ILogger } from '../../../../src/utils/tasks-manager/createLogger.js';
import {
  ILock,
  ILockProvider,
} from '../../../../src/utils/tasks-manager/pgLockAndListen.js';

describe('LeaderElector', () => {
  let mockLogger: ILogger;
  let mockLock: ILock;
  let mockLockProvider: ILockProvider;
  let leaderElector: LeaderElector;

  const lockKey = 'test-lock';
  const followerIntervalMs = 1000;
  const config = { lockKey, followerIntervalMs };

  beforeEach(() => {
    mockLogger = {
      info: vi.fn(),
      error: vi.fn(),
    };
    mockLock = {
      release: vi.fn(),
    };
    mockLockProvider = {
      tryAcquire: vi.fn(),
    } as ILockProvider;

    leaderElector = new LeaderElector(
      { logger: mockLogger, lockProvider: mockLockProvider },
      config
    );

    vi.useFakeTimers();
  });

  afterEach(async () => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
    await leaderElector.stop();
  });

  it('should initialize with IDLE role', () => {
    expect(leaderElector.getRole()).toBe(Role.IDLE);
  });

  it('start should log and attempt to become leader', () => {
    leaderElector.start();
    expect(mockLogger.info).toHaveBeenCalledWith('Leader Elector starting...');
    expect(mockLockProvider.tryAcquire).toHaveBeenCalledWith(lockKey);
  });

  it('stop should clear interval, release lock if active, and log', async () => {
    (mockLockProvider.tryAcquire as any).mockResolvedValue(mockLock);
    leaderElector.start();
    await vi.runAllTimersAsync();

    expect(leaderElector.getRole()).toBe(Role.LEADER);

    await leaderElector.stop();

    expect(mockLogger.info).toHaveBeenCalledWith('Leader Elector stopping...');
    expect(mockLock.release).toHaveBeenCalled();
    expect(leaderElector.getRole()).toBe(Role.IDLE);
    expect(mockLogger.info).toHaveBeenCalledWith('LEADER state cleaned up.');
    expect(mockLogger.info).toHaveBeenCalledWith('Leader Elector stopped.');
  });

  it('stop should not try to release lock if not active', async () => {
    (mockLockProvider.tryAcquire as any).mockResolvedValue(null);
    leaderElector.start();
    await vi.advanceTimersByTime(0); // await has effect here. If you remove it, the test fails

    expect(leaderElector.getRole()).toBe(Role.FOLLOWER);

    await leaderElector.stop();

    expect(mockLock.release).not.toHaveBeenCalled();
  });

  it('attemptToBecomeLeader should become LEADER if lock is acquired', async () => {
    (mockLockProvider.tryAcquire as any).mockResolvedValue(mockLock);
    leaderElector.start();
    await vi.runAllTimersAsync();

    expect(mockLockProvider.tryAcquire).toHaveBeenCalledWith(lockKey);
    expect(leaderElector.getRole()).toBe(Role.LEADER);
    expect(mockLogger.info).toHaveBeenCalledWith('Role is now LEADER.');
  });

  it('attemptToBecomeLeader should become FOLLOWER if lock is not acquired', async () => {
    (mockLockProvider.tryAcquire as any).mockResolvedValue(null);
    leaderElector.start();
    await vi.advanceTimersByTime(0);

    expect(mockLockProvider.tryAcquire as any).toHaveBeenCalledWith(lockKey);
    expect(leaderElector.getRole()).toBe(Role.FOLLOWER);
    expect(mockLogger.info).toHaveBeenCalledWith(
      `Role is now FOLLOWER. Will retry in ${followerIntervalMs}ms.`
    );
  });

  it('attemptToBecomeLeader should not run if stopped', async () => {
    leaderElector.start();
    await leaderElector.stop();
    (mockLockProvider.tryAcquire as any).mockClear();

    await (leaderElector as any).attemptToBecomeLeader();

    expect(mockLockProvider.tryAcquire).not.toHaveBeenCalled();
  });

  it('attemptToBecomeLeader should not run if already LEADER', async () => {
    (mockLockProvider.tryAcquire as any).mockResolvedValue(mockLock);
    leaderElector.start();
    await vi.runAllTimersAsync(); // Become leader

    (mockLockProvider.tryAcquire as any).mockClear();

    await (leaderElector as any).attemptToBecomeLeader();

    expect(mockLockProvider.tryAcquire).not.toHaveBeenCalled();
  });

  it('becomeFollower should set interval to re-attempt leadership', async () => {
    (mockLockProvider.tryAcquire as any).mockResolvedValue(null);
    leaderElector.start();
    await vi.advanceTimersByTime(0);

    expect(leaderElector.getRole()).toBe(Role.FOLLOWER);
    expect(mockLockProvider.tryAcquire as any).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(followerIntervalMs);
    await vi.advanceTimersByTime(0);

    expect(mockLockProvider.tryAcquire as any).toHaveBeenCalledTimes(2);
  });

  it('cleanUpLeaderState should release active lock and log', async () => {
    (mockLockProvider.tryAcquire as any).mockResolvedValue(mockLock);
    leaderElector.start();
    await vi.runAllTimersAsync(); // Become leader

    expect(leaderElector.getRole()).toBe(Role.LEADER);
    expect(mockLock.release).not.toHaveBeenCalled();

    await (leaderElector as any).cleanUpLeaderState();

    expect(mockLock.release).toHaveBeenCalled();
    expect(mockLogger.info).toHaveBeenCalledWith('LEADER state cleaned up.');
  });

  it('cleanUpLeaderState should not try to release lock if no active lock', async () => {
    await (leaderElector as any).cleanUpLeaderState();
    expect(mockLock.release).not.toHaveBeenCalled();
  });

  it('getRole should return the current role', () => {
    expect(leaderElector.getRole()).toBe(Role.IDLE);
    (leaderElector as any).role = Role.LEADER;
    expect(leaderElector.getRole()).toBe(Role.LEADER);
  });

  it('should release lock if stopped while acquiring lock', async () => {
    const acquirePromise = new Promise<ILock | null>((resolve) => {
      setTimeout(() => resolve(mockLock), 50);
    });
    (mockLockProvider.tryAcquire as any).mockReturnValue(acquirePromise);

    leaderElector.start();
    expect(mockLogger.info).toHaveBeenCalledWith('Leader Elector starting...');

    // Advance timers just enough for tryAcquire to be called, but not resolved
    vi.advanceTimersByTime(1);

    // Stop the elector while lock acquisition is pending
    await leaderElector.stop();

    // Now let the lock acquisition resolve
    vi.advanceTimersByTime(50);
    await acquirePromise;

    expect(mockLock.release).toHaveBeenCalled();
    expect(mockLogger.info).toHaveBeenCalledWith('Leader Elector stopping...');
    expect(leaderElector.getRole()).toBe(Role.IDLE);
  });

  it('should handle connection lost callback when LEADER loses database connection', async () => {
    let connectionLostCallback: (() => void) | null = null;

    const mockLockWithCallback = {
      release: vi.fn(),
      setConnectionLostCallback: vi.fn((callback: () => void) => {
        connectionLostCallback = callback;
      }),
    };

    (mockLockProvider.tryAcquire as any).mockResolvedValue(
      mockLockWithCallback
    );

    leaderElector.start();
    await vi.runAllTimersAsync();

    expect(leaderElector.getRole()).toBe(Role.LEADER);
    expect(mockLockWithCallback.setConnectionLostCallback).toHaveBeenCalled();

    // Simulate connection loss
    expect(connectionLostCallback).not.toBeNull();
    connectionLostCallback!();

    expect(mockLogger.info).toHaveBeenCalledWith(
      'Lost database connection. Transitioning from LEADER to FOLLOWER.'
    );
    expect(leaderElector.getRole()).toBe(Role.FOLLOWER);

    (mockLockProvider.tryAcquire as any).mockClear();
    vi.advanceTimersByTime(followerIntervalMs);
    await vi.advanceTimersByTime(0);

    expect(mockLockProvider.tryAcquire).toHaveBeenCalledTimes(1);
  });
});
