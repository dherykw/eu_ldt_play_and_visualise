// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  startLeaderElection,
  stopLeaderElection,
  getLeaderElector,
} from '../../../../src/utils/tasks-manager/startLeaderElection.js';

describe('startLeaderElection', () => {
  const mockLogger = {
    info: vi.fn(),
    error: vi.fn(),
  };

  const mockLockProvider = vi.fn(() => ({ tryAcquire: vi.fn() }));
  let mockLeaderElectorStart: any;
  let mockLeaderElectorStop: any;
  let mockElectorClass: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockLeaderElectorStart = vi.fn();
    mockLeaderElectorStop = vi.fn();

    mockElectorClass = vi.fn(function (this: any) {
      this.start = mockLeaderElectorStart;
      this.stop = mockLeaderElectorStop;
      this.getRole = vi.fn();
    });
  });

  afterEach(async () => {
    await stopLeaderElection();
  });

  it('should initialize and start LeaderElector', () => {
    const dbConfig = {
      user: 'test',
      host: 'localhost',
      database: 'testdb',
      password: 'pass',
      port: 5432,
    };

    startLeaderElection(
      {
        logger: mockLogger as any,
        lockProvider: mockLockProvider as any,
        LeaderElectorImpl: mockElectorClass,
      },
      dbConfig
    );

    expect(mockElectorClass).toHaveBeenCalledWith(
      expect.objectContaining({ logger: mockLogger }),
      expect.objectContaining({
        lockKey: '1234567890',
        followerIntervalMs: 5000,
      })
    );
    expect(mockLeaderElectorStart).toHaveBeenCalledTimes(1);
  });

  it('should return elector instance via getLeaderElector', () => {
    const dbConfig = {
      user: 'test',
      host: 'localhost',
      database: 'testdb',
      password: 'pass',
      port: 5432,
    };

    startLeaderElection(
      {
        logger: mockLogger as any,
        lockProvider: mockLockProvider as any,
        LeaderElectorImpl: mockElectorClass,
      },
      dbConfig
    );

    const elector = getLeaderElector();
    expect(elector).toBeDefined();
  });

  it('should throw error if getLeaderElector called before initialization', () => {
    expect(() => getLeaderElector()).toThrow(
      'LeaderElector has not been initialized.'
    );
  });

  it('should stop elector on stopLeaderElection', async () => {
    const dbConfig = {
      user: 'test',
      host: 'localhost',
      database: 'testdb',
      password: 'pass',
      port: 5432,
    };

    startLeaderElection(
      {
        logger: mockLogger as any,
        lockProvider: mockLockProvider as any,
        LeaderElectorImpl: mockElectorClass,
      },
      dbConfig
    );

    await stopLeaderElection();

    expect(mockLeaderElectorStop).toHaveBeenCalledTimes(1);
  });
});
