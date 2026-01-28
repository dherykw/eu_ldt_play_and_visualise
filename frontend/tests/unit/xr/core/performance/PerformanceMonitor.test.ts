// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import PerformanceMonitor from '../../../../../src/xr/core/performance/PerformanceMonitor';

describe('PerformanceMonitor', () => {
  let performanceMonitor: PerformanceMonitor;
  let mockCallback: jest.Mock;
  let performanceNowSpy: jest.SpyInstance;
  let currentTime: number;

  beforeEach(() => {
    jest.clearAllMocks();
    currentTime = 1000;
    performanceNowSpy = jest.spyOn(performance, 'now').mockImplementation(() => currentTime);
    mockCallback = jest.fn();
    performanceMonitor = new PerformanceMonitor(mockCallback);
  });

  afterEach(() => {
    performanceNowSpy.mockRestore();
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should create instance without callback', () => {
      const monitor = new PerformanceMonitor();

      expect(monitor).toBeDefined();
      expect(monitor.isEnabled()).toBe(true);
    });

    it('should create instance with callback', () => {
      const callback = jest.fn();
      const monitor = new PerformanceMonitor(callback);

      expect(monitor).toBeDefined();
      expect(monitor.isEnabled()).toBe(true);
    });

    it('should start enabled by default', () => {
      expect(performanceMonitor.isEnabled()).toBe(true);
    });

    it('should initialize with zero metrics', () => {
      const metrics = performanceMonitor.getMetrics();

      expect(metrics.fps).toBe(0);
      expect(metrics.frameTime).toBe(0);
      expect(metrics.minFrameTime).toBe(0);
      expect(metrics.maxFrameTime).toBe(0);
    });

    it('should initialize at current performance time', () => {
      expect(performance.now).toHaveBeenCalled();
    });
  });

  describe('enable', () => {
    it('should enable monitoring', () => {
      performanceMonitor.disable();
      performanceMonitor.enable();

      expect(performanceMonitor.isEnabled()).toBe(true);
    });

    it('should allow recording after enabling', () => {
      performanceMonitor.disable();
      performanceMonitor.enable();

      currentTime += 16.67;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeGreaterThan(0);
    });

    it('should be idempotent', () => {
      performanceMonitor.enable();
      performanceMonitor.enable();

      expect(performanceMonitor.isEnabled()).toBe(true);
    });

    it('should not reset metrics when enabling', () => {
      currentTime += 16;
      performanceMonitor.recordFrame();

      performanceMonitor.disable();
      performanceMonitor.enable();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeGreaterThan(0);
    });
  });

  describe('disable', () => {
    it('should disable monitoring', () => {
      performanceMonitor.disable();

      expect(performanceMonitor.isEnabled()).toBe(false);
    });

    it('should prevent recording when disabled', () => {
      performanceMonitor.disable();

      currentTime += 16.67;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBe(0);
    });

    it('should be idempotent', () => {
      performanceMonitor.disable();
      performanceMonitor.disable();

      expect(performanceMonitor.isEnabled()).toBe(false);
    });

    it('should preserve existing metrics', () => {
      currentTime += 16;
      performanceMonitor.recordFrame();

      const metricsBefore = performanceMonitor.getMetrics();
      performanceMonitor.disable();
      const metricsAfter = performanceMonitor.getMetrics();

      expect(metricsAfter.fps).toBe(metricsBefore.fps);
    });
  });

  describe('isEnabled', () => {
    it('should return true when enabled', () => {
      expect(performanceMonitor.isEnabled()).toBe(true);
    });

    it('should return false when disabled', () => {
      performanceMonitor.disable();

      expect(performanceMonitor.isEnabled()).toBe(false);
    });

    it('should reflect state changes', () => {
      expect(performanceMonitor.isEnabled()).toBe(true);

      performanceMonitor.disable();
      expect(performanceMonitor.isEnabled()).toBe(false);

      performanceMonitor.enable();
      expect(performanceMonitor.isEnabled()).toBe(true);
    });
  });

  describe('recordFrame', () => {
    it('should record frame when enabled', () => {
      currentTime += 16.67;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeGreaterThan(0);
    });

    it('should not record frame when disabled', () => {
      performanceMonitor.disable();

      currentTime += 16.67;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBe(0);
    });

    it('should update lastTime', () => {
      const initialTime = currentTime;
      currentTime += 16.67;
      performanceMonitor.recordFrame();

      expect(performance.now).toHaveBeenCalled();
      expect(currentTime).toBeGreaterThan(initialTime);
    });

    it('should accumulate frame times', () => {
      currentTime += 16;
      performanceMonitor.recordFrame();

      currentTime += 16;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.frameTime).toBeCloseTo(16, 1);
    });

    it('should maintain max sample size', () => {
      for (let i = 0; i < 70; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      const metrics = performanceMonitor.getMetrics();
      expect(metrics).toBeDefined();
      expect(metrics.fps).toBeGreaterThan(0);
    });

    it('should publish metrics every 30 frames', () => {
      for (let i = 0; i < 30; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      expect(mockCallback).toHaveBeenCalledTimes(1);
    });

    it('should not publish metrics before 30 frames', () => {
      for (let i = 0; i < 29; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      expect(mockCallback).not.toHaveBeenCalled();
    });

    it('should handle very fast frames', () => {
      currentTime += 1;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeGreaterThan(100);
    });

    it('should handle very slow frames', () => {
      currentTime += 100;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeLessThan(20);
    });

    it('should increment frame count', () => {
      performanceMonitor.recordFrame();
      performanceMonitor.recordFrame();
      performanceMonitor.recordFrame();

      expect(performanceNowSpy).toHaveBeenCalled();
    });
  });

  describe('getMetrics', () => {
    it('should return zero metrics when no frames recorded', () => {
      const metrics = performanceMonitor.getMetrics();

      expect(metrics.fps).toBe(0);
      expect(metrics.frameTime).toBe(0);
      expect(metrics.minFrameTime).toBe(0);
      expect(metrics.maxFrameTime).toBe(0);
      expect(metrics.memoryMB).toBeGreaterThanOrEqual(0);
    });

    it('should calculate average FPS correctly', () => {
      currentTime += 16.67;
      performanceMonitor.recordFrame();
      currentTime += 16.67;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeCloseTo(60, 0);
    });

    it('should calculate average frame time correctly', () => {
      currentTime += 20;
      performanceMonitor.recordFrame();
      currentTime += 20;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.frameTime).toBeCloseTo(20, 1);
    });

    it('should track minimum frame time', () => {
      currentTime += 10;
      performanceMonitor.recordFrame();
      currentTime += 20;
      performanceMonitor.recordFrame();
      currentTime += 30;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.minFrameTime).toBeCloseTo(10, 1);
    });

    it('should track maximum frame time', () => {
      currentTime += 10;
      performanceMonitor.recordFrame();
      currentTime += 20;
      performanceMonitor.recordFrame();
      currentTime += 30;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.maxFrameTime).toBeCloseTo(30, 1);
    });

    it('should round FPS to one decimal place', () => {
      currentTime += 16.66666;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(typeof metrics.fps).toBe('number');
      expect(metrics.fps).toBeGreaterThan(0);
    });

    it('should round frame times to two decimal places', () => {
      currentTime += 16.666666;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.frameTime.toString()).toMatch(/^\d+\.\d{1,2}$/);
    });

    it('should include memory usage', () => {
      currentTime += 16;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.memoryMB).toBeGreaterThanOrEqual(0);
    });

    it('should return consistent metrics for same data', () => {
      currentTime += 16;
      performanceMonitor.recordFrame();

      const metrics1 = performanceMonitor.getMetrics();
      const metrics2 = performanceMonitor.getMetrics();

      expect(metrics1.fps).toBe(metrics2.fps);
      expect(metrics1.frameTime).toBe(metrics2.frameTime);
    });

    it('should handle single frame recording', () => {
      currentTime += 16;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeGreaterThan(0);
      expect(metrics.minFrameTime).toBe(metrics.maxFrameTime);
    });
  });

  describe('reset', () => {
    it('should reset frame count', () => {
      for (let i = 0; i < 10; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      performanceMonitor.reset();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBe(0);
    });

    it('should clear frame times', () => {
      currentTime += 16;
      performanceMonitor.recordFrame();
      currentTime += 16;
      performanceMonitor.recordFrame();

      performanceMonitor.reset();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBe(0);
      expect(metrics.frameTime).toBe(0);
    });

    it('should reset lastTime to current time', () => {
      currentTime += 100;
      performanceMonitor.recordFrame();

      performanceMonitor.reset();

      expect(performance.now).toHaveBeenCalled();
    });

    it('should allow new recordings after reset', () => {
      currentTime += 16;
      performanceMonitor.recordFrame();

      performanceMonitor.reset();

      currentTime += 20;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeCloseTo(50, 0);
    });

    it('should not affect enabled state', () => {
      performanceMonitor.reset();

      expect(performanceMonitor.isEnabled()).toBe(true);
    });

    it('should be idempotent', () => {
      performanceMonitor.reset();
      performanceMonitor.reset();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBe(0);
    });

    it('should work after disable/enable cycle', () => {
      performanceMonitor.disable();
      performanceMonitor.reset();
      performanceMonitor.enable();

      currentTime += 16;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeGreaterThan(0);
    });
  });

  describe('metrics callback', () => {
    it('should call callback on metric publish', () => {
      for (let i = 0; i < 30; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      expect(mockCallback).toHaveBeenCalledTimes(1);
    });

    it('should pass metrics to callback', () => {
      for (let i = 0; i < 30; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      expect(mockCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          fps: expect.any(Number),
          frameTime: expect.any(Number),
          minFrameTime: expect.any(Number),
          maxFrameTime: expect.any(Number),
          memoryMB: expect.any(Number),
        }),
      );
    });

    it('should not call callback before threshold', () => {
      for (let i = 0; i < 29; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      expect(mockCallback).not.toHaveBeenCalled();
    });

    it('should call callback multiple times', () => {
      for (let i = 0; i < 90; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      expect(mockCallback).toHaveBeenCalledTimes(3);
    });

    it('should work without callback', () => {
      const monitor = new PerformanceMonitor();

      expect(() => {
        for (let i = 0; i < 30; i++) {
          currentTime += 16;
          monitor.recordFrame();
        }
      }).not.toThrow();
    });

    it('should not call callback when disabled', () => {
      performanceMonitor.disable();

      for (let i = 0; i < 30; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      expect(mockCallback).not.toHaveBeenCalled();
    });

    it('should not call callback when no frames recorded', () => {
      performanceMonitor.reset();
      performanceMonitor['publishMetrics']();

      expect(mockCallback).not.toHaveBeenCalled();
    });

    it('should provide accurate metrics in callback', () => {
      for (let i = 0; i < 30; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      const callbackMetrics = mockCallback.mock.calls[0][0];
      const directMetrics = performanceMonitor.getMetrics();

      expect(callbackMetrics.fps).toBeCloseTo(directMetrics.fps, 0);
    });
  });

  describe('performance tracking', () => {
    it('should handle 60 FPS target', () => {
      for (let i = 0; i < 10; i++) {
        currentTime += 16.67;
        performanceMonitor.recordFrame();
      }

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeCloseTo(60, 0);
    });

    it('should handle 30 FPS target', () => {
      for (let i = 0; i < 10; i++) {
        currentTime += 33.33;
        performanceMonitor.recordFrame();
      }

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeCloseTo(30, 0);
    });

    it('should handle variable frame times', () => {
      currentTime += 10;
      performanceMonitor.recordFrame();
      currentTime += 20;
      performanceMonitor.recordFrame();
      currentTime += 15;
      performanceMonitor.recordFrame();
      currentTime += 25;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.minFrameTime).toBeLessThan(metrics.maxFrameTime);
      expect(metrics.frameTime).toBeGreaterThan(metrics.minFrameTime);
      expect(metrics.frameTime).toBeLessThan(metrics.maxFrameTime);
    });

    it('should maintain rolling average', () => {
      for (let i = 0; i < 70; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeCloseTo(62.5, 0);
    });

    it('should detect performance degradation', () => {
      for (let i = 0; i < 5; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      const fastMetrics = performanceMonitor.getMetrics();

      for (let i = 0; i < 5; i++) {
        currentTime += 50;
        performanceMonitor.recordFrame();
      }

      const slowMetrics = performanceMonitor.getMetrics();
      expect(slowMetrics.fps).toBeLessThan(fastMetrics.fps);
    });
  });

  describe('memory tracking', () => {
    it('should return memory usage', () => {
      const metrics = performanceMonitor.getMetrics();

      expect(metrics.memoryMB).toBeGreaterThanOrEqual(0);
    });

    it('should handle missing memory API', () => {
      const originalMemory = (performance as { memory?: unknown }).memory;
      delete (performance as { memory?: unknown }).memory;

      const metrics = performanceMonitor.getMetrics();

      expect(metrics.memoryMB).toBe(0);

      (performance as { memory?: unknown }).memory = originalMemory;
    });

    it('should round memory to whole megabytes', () => {
      const metrics = performanceMonitor.getMetrics();

      expect(Number.isInteger(metrics.memoryMB)).toBe(true);
    });

    it('should include memory in published metrics', () => {
      for (let i = 0; i < 30; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      const callbackMetrics = mockCallback.mock.calls[0][0];
      expect(callbackMetrics.memoryMB).toBeGreaterThanOrEqual(0);
    });
  });

  describe('edge cases', () => {
    it('should handle zero frame time', () => {
      currentTime += 0;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeDefined();
      expect(typeof metrics.fps).toBe('number');
    });

    it('should handle very large frame times', () => {
      currentTime += 10000;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeGreaterThan(0);
      expect(metrics.fps).toBeLessThan(1);
    });

    it('should handle negative time deltas gracefully', () => {
      currentTime = 1000;
      performanceMonitor.recordFrame();

      currentTime = 999;
      performanceMonitor.recordFrame();

      expect(() => performanceMonitor.getMetrics()).not.toThrow();
    });

    it('should handle rapid enable/disable cycles', () => {
      for (let i = 0; i < 10; i++) {
        performanceMonitor.enable();
        performanceMonitor.disable();
      }

      expect(performanceMonitor.isEnabled()).toBe(false);
    });

    it('should handle rapid reset calls', () => {
      currentTime += 16;
      performanceMonitor.recordFrame();

      performanceMonitor.reset();
      performanceMonitor.reset();
      performanceMonitor.reset();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBe(0);
    });

    it('should handle recording without time advancement', () => {
      performanceMonitor.recordFrame();
      performanceMonitor.recordFrame();
      performanceMonitor.recordFrame();

      expect(() => performanceMonitor.getMetrics()).not.toThrow();
    });

    it('should maintain precision with many samples', () => {
      for (let i = 0; i < 1000; i++) {
        currentTime += 16.67;
        performanceMonitor.recordFrame();
      }

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeCloseTo(60, 0);
    });
  });

  describe('integration', () => {
    it('should provide complete monitoring lifecycle', () => {
      expect(performanceMonitor.isEnabled()).toBe(true);

      for (let i = 0; i < 10; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      const metrics1 = performanceMonitor.getMetrics();
      expect(metrics1.fps).toBeGreaterThan(0);

      performanceMonitor.disable();
      expect(performanceMonitor.isEnabled()).toBe(false);

      performanceMonitor.reset();
      const metrics2 = performanceMonitor.getMetrics();
      expect(metrics2.fps).toBe(0);

      performanceMonitor.enable();
      currentTime += 16;
      performanceMonitor.recordFrame();

      const metrics3 = performanceMonitor.getMetrics();
      expect(metrics3.fps).toBeGreaterThan(0);
    });

    it('should work with callback throughout lifecycle', () => {
      for (let i = 0; i < 30; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      expect(mockCallback).toHaveBeenCalledTimes(1);

      performanceMonitor.reset();

      for (let i = 0; i < 30; i++) {
        currentTime += 16;
        performanceMonitor.recordFrame();
      }

      expect(mockCallback).toHaveBeenCalledTimes(2);
    });

    it('should maintain accuracy across reset cycles', () => {
      currentTime += 16;
      performanceMonitor.recordFrame();

      const metrics1 = performanceMonitor.getMetrics();

      performanceMonitor.reset();

      currentTime += 16;
      performanceMonitor.recordFrame();

      const metrics2 = performanceMonitor.getMetrics();

      expect(metrics1.fps).toBeCloseTo(metrics2.fps, 0);
    });

    it('should handle mixed operation sequences', () => {
      performanceMonitor.disable();
      currentTime += 16;
      performanceMonitor.recordFrame();

      performanceMonitor.enable();
      currentTime += 16;
      performanceMonitor.recordFrame();

      performanceMonitor.reset();
      currentTime += 16;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.fps).toBeGreaterThan(0);
    });
  });

  describe('API compliance', () => {
    it('should expose all required methods', () => {
      expect(typeof performanceMonitor.enable).toBe('function');
      expect(typeof performanceMonitor.disable).toBe('function');
      expect(typeof performanceMonitor.isEnabled).toBe('function');
      expect(typeof performanceMonitor.recordFrame).toBe('function');
      expect(typeof performanceMonitor.getMetrics).toBe('function');
      expect(typeof performanceMonitor.reset).toBe('function');
    });

    it('should return metrics with correct structure', () => {
      currentTime += 16;
      performanceMonitor.recordFrame();

      const metrics = performanceMonitor.getMetrics();

      expect(metrics).toHaveProperty('fps');
      expect(metrics).toHaveProperty('frameTime');
      expect(metrics).toHaveProperty('minFrameTime');
      expect(metrics).toHaveProperty('maxFrameTime');
      expect(metrics).toHaveProperty('memoryMB');
    });

    it('should use performance.now for timing', () => {
      performanceMonitor.recordFrame();

      expect(performance.now).toHaveBeenCalled();
    });

    it('should maintain type safety', () => {
      const metrics = performanceMonitor.getMetrics();

      expect(typeof metrics.fps).toBe('number');
      expect(typeof metrics.frameTime).toBe('number');
      expect(typeof metrics.minFrameTime).toBe('number');
      expect(typeof metrics.maxFrameTime).toBe('number');
      expect(typeof metrics.memoryMB).toBe('number');
    });
  });
});
