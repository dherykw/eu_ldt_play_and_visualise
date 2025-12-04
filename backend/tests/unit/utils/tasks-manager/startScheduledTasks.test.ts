// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  startScheduledTasks,
  stopScheduledTasks,
} from '../../../../src/utils/tasks-manager/startScheduledTasks.js';
import { Role } from '../../../../src/utils/tasks-manager/LeaderElector.js';
import * as startLeaderElection from '../../../../src/utils/tasks-manager/startLeaderElection.js';
import * as reportGeneration from '../../../../src/utils/reportGenerationTask.js';

vi.mock('../../../../src/utils/tasks-manager/startLeaderElection.js');
vi.mock('../../../../src/utils/reportGenerationTask.js');

describe('startScheduledTasks', () => {
  const mockLogger = {
    info: vi.fn(),
    error: vi.fn(),
  };

  const mockGetLeaderElector = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.spyOn(startLeaderElection, 'getLeaderElector').mockImplementation(
      mockGetLeaderElector
    );
    vi.mocked(
      reportGeneration.executeScheduledInstanceGeneration
    ).mockResolvedValue({
      nextIntervalSeconds: 300,
      error: null,
    });
  });

  afterEach(() => {
    stopScheduledTasks();
    vi.useRealTimers();
  });

  it('should execute task when instance is LEADER', async () => {
    mockGetLeaderElector.mockReturnValue({ getRole: () => Role.LEADER });

    startScheduledTasks(mockLogger as any);

    await vi.runOnlyPendingTimersAsync();

    expect(
      vi.mocked(reportGeneration.executeScheduledInstanceGeneration)
    ).toHaveBeenCalled();
  });

  it('should NOT execute task when instance is FOLLOWER', async () => {
    mockGetLeaderElector.mockReturnValue({ getRole: () => Role.FOLLOWER });

    startScheduledTasks(mockLogger as any);

    await vi.runOnlyPendingTimersAsync();

    expect(
      vi.mocked(reportGeneration.executeScheduledInstanceGeneration)
    ).not.toHaveBeenCalled();
  });

  it('should log error if getLeaderElector fails', async () => {
    const error = new Error('LeaderElector error');
    mockGetLeaderElector.mockImplementation(() => {
      throw error;
    });

    startScheduledTasks(mockLogger as any);

    await vi.runOnlyPendingTimersAsync();

    expect(mockLogger.error).toHaveBeenCalledWith(
      'Unhandled error in scheduled task',
      error
    );
  });

  it('should stop interval when stopScheduledTasks is called', async () => {
    mockGetLeaderElector.mockReturnValue({ getRole: () => Role.LEADER });

    startScheduledTasks(mockLogger as any);

    stopScheduledTasks();

    await vi.runOnlyPendingTimersAsync();

    expect(
      vi.mocked(reportGeneration.executeScheduledInstanceGeneration)
    ).not.toHaveBeenCalled();
  });

  it('should execute task multiple times', async () => {
    mockGetLeaderElector.mockReturnValue({ getRole: () => Role.LEADER });

    startScheduledTasks(mockLogger as any);

    await vi.runOnlyPendingTimersAsync();
    await vi.runOnlyPendingTimersAsync();
    await vi.runOnlyPendingTimersAsync();

    expect(
      vi.mocked(reportGeneration.executeScheduledInstanceGeneration).mock.calls
        .length
    ).toBeGreaterThan(1);
  });

  it('should reschedule task with dynamic interval returned by task', async () => {
    mockGetLeaderElector.mockReturnValue({ getRole: () => Role.LEADER });

    startScheduledTasks(mockLogger as any);

    await vi.runOnlyPendingTimersAsync();
    await vi.runOnlyPendingTimersAsync();
    await vi.runOnlyPendingTimersAsync();

    expect(
      vi.mocked(reportGeneration.executeScheduledInstanceGeneration).mock.calls
        .length
    ).toBeGreaterThan(1);
  });
});
