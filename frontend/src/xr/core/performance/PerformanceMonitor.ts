// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

interface PerformanceMetrics {
  fps: number;
  frameTime: number;
  minFrameTime: number;
  maxFrameTime: number;
  memoryMB: number;
}

export default class PerformanceMonitor {
  private frameCount: number = 0;
  private lastTime: number = performance.now();
  private frameTimes: number[] = [];
  private readonly maxSamples: number = 60;
  private enabled: boolean = true;

  constructor(private readonly onMetricsUpdate?: (metrics: PerformanceMetrics) => void) {}

  public enable(): void {
    this.enabled = true;
  }

  public disable(): void {
    this.enabled = false;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public recordFrame(): void {
    if (!this.enabled) return;

    const now = performance.now();
    const frameTime = now - this.lastTime;
    this.lastTime = now;

    this.frameTimes.push(frameTime);
    if (this.frameTimes.length > this.maxSamples) {
      this.frameTimes.shift();
    }

    this.frameCount += 1;

    if (this.frameCount % 30 === 0) {
      this.publishMetrics();
    }
  }

  private publishMetrics(): void {
    if (this.frameTimes.length === 0) return;

    const avgFrameTime = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    const minFrameTime = Math.min(...this.frameTimes);
    const maxFrameTime = Math.max(...this.frameTimes);
    const fps = 1000 / avgFrameTime;

    const memoryMB = this.getMemoryUsageMB();

    const metrics: PerformanceMetrics = {
      fps: Math.round(fps * 10) / 10,
      frameTime: Math.round(avgFrameTime * 100) / 100,
      minFrameTime: Math.round(minFrameTime * 100) / 100,
      maxFrameTime: Math.round(maxFrameTime * 100) / 100,
      memoryMB,
    };

    if (this.onMetricsUpdate) {
      this.onMetricsUpdate(metrics);
    }
  }

  private getMemoryUsageMB(): number {
    type PerfWithMemory = Performance & { memory?: { usedJSHeapSize: number } };
    const perfMemory = (performance as PerfWithMemory).memory;
    if (perfMemory) {
      return Math.round(perfMemory.usedJSHeapSize / 1048576);
    }
    return 0;
  }

  public getMetrics(): PerformanceMetrics {
    if (this.frameTimes.length === 0) {
      return {
        fps: 0,
        frameTime: 0,
        minFrameTime: 0,
        maxFrameTime: 0,
        memoryMB: 0,
      };
    }

    const avgFrameTime = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    const minFrameTime = Math.min(...this.frameTimes);
    const maxFrameTime = Math.max(...this.frameTimes);
    const fps = 1000 / avgFrameTime;

    return {
      fps: Math.round(fps * 10) / 10,
      frameTime: Math.round(avgFrameTime * 100) / 100,
      minFrameTime: Math.round(minFrameTime * 100) / 100,
      maxFrameTime: Math.round(maxFrameTime * 100) / 100,
      memoryMB: this.getMemoryUsageMB(),
    };
  }

  public reset(): void {
    this.frameCount = 0;
    this.frameTimes = [];
    this.lastTime = performance.now();
  }
}

export type { PerformanceMetrics };
