// SPDX-License-Identifier: EUPL-1.2
import { afterEach, expect, it, vi } from 'vitest';
import { executeScheduledInstanceGeneration } from '../../../src/utils/reportGenerationTask';
import { getLeaderElector } from '../../../src/utils/tasks-manager/startLeaderElection';
import { createLogger } from '../../../src/utils/tasks-manager/createLogger';
import { Role } from '../../../src/utils/tasks-manager/LeaderElector';
import {
  INITIAL_TASK_INTERVAL_SECONDS, startScheduledTasks, stopScheduledTasks,
} from '../../../src/utils/tasks-manager/startScheduledTasks';

vi.mock('../../../src/utils/reportGenerationTask', () => ({
  executeScheduledInstanceGeneration: vi.fn(),
}));
vi.mock('../../../src/utils/tasks-manager/startLeaderElection', () => ({
  getLeaderElector: vi.fn(),
}));

afterEach(async () => {
  await stopScheduledTasks();
  vi.useRealTimers();
  vi.resetAllMocks();
});

it('drains a running report and does not schedule another after removal', async () => {
  vi.useFakeTimers();
  vi.mocked(getLeaderElector).mockReturnValue({ getRole: () => Role.LEADER } as ReturnType<typeof getLeaderElector>);
  let finish!: () => void;
  vi.mocked(executeScheduledInstanceGeneration).mockImplementation(() =>
    new Promise((resolve) => {
      finish = () => resolve({ nextIntervalSeconds: 30, error: null });
    }),
  );

  startScheduledTasks(createLogger(console));
  await vi.advanceTimersByTimeAsync(INITIAL_TASK_INTERVAL_SECONDS * 1000);
  expect(executeScheduledInstanceGeneration).toHaveBeenCalledTimes(1);

  const stopped = vi.fn();
  const close = stopScheduledTasks().then(stopped);
  try {
    await Promise.resolve();
    expect(stopped).not.toHaveBeenCalled();
  } finally {
    finish();
    await close;
  }
  await vi.advanceTimersByTimeAsync(60_000);
  expect(executeScheduledInstanceGeneration).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
});
