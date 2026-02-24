// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import type { GesturePointerEvent } from './GestureInputSurface';

export type TapPanPinchConfig = {
  tapMaxMs?: number;
  tapMaxMovePx?: number;
  panStartThresholdPx?: number;
  panMinMovePx?: number;
  pinchMinDeltaPx?: number;
};

export type TapPanPinchCallbacks = {
  onTap: (x: number, y: number) => void;
  onPanStart: (x: number, y: number) => void;
  onPanMove: (dx: number, dy: number, x: number, y: number) => void;
  onPanEnd: () => void;
  onPinchStart: () => void;
  onPinchDelta: (delta: number) => void;
  onPinchEnd: () => void;
  onCancel: () => void;
};

type Point = { x: number; y: number; t: number };

export default class TapPanPinchRecognizer {
  private readonly cfg: Required<TapPanPinchConfig>;
  private readonly cb: TapPanPinchCallbacks;

  private readonly pointers = new Map<number, Point>();
  private dominantPointerId: number | null = null;
  private tapStart: Point | null = null;
  private lastPanPos: Point | null = null;
  private isPanning = false;
  private isPinching = false;
  private lastPinchDistance: number | null = null;

  constructor(callbacks: TapPanPinchCallbacks, config?: TapPanPinchConfig) {
    this.cb = callbacks;
    this.cfg = {
      tapMaxMs: config?.tapMaxMs ?? 300,
      tapMaxMovePx: config?.tapMaxMovePx ?? 10,
      panStartThresholdPx: config?.panStartThresholdPx ?? 0,
      panMinMovePx: config?.panMinMovePx ?? 0,
      pinchMinDeltaPx: config?.pinchMinDeltaPx ?? 0.5,
    };
  }

  public reset(): void {
    this.pointers.clear();
    this.dominantPointerId = null;
    this.tapStart = null;
    this.lastPanPos = null;
    this.isPanning = false;
    this.isPinching = false;
    this.lastPinchDistance = null;
  }

  public handle(e: GesturePointerEvent): void {
    const p: Point = { x: e.localX, y: e.localY, t: this.nowMs(e) };

    if (e.phase === 'down') {
      this.handleDown(e.pointerId, p);
      return;
    }

    if (e.phase === 'move') {
      this.handleMove(e.pointerId, p);
      return;
    }

    if (e.phase === 'up') {
      this.handleUp(e.pointerId, p);
      return;
    }

    if (e.phase === 'cancel' || e.phase === 'lostcapture') {
      this.handleCancel(e.pointerId);
    }
  }

  private handleDown(pointerId: number, p: Point): void {
    this.pointers.set(pointerId, p);

    if (this.pointers.size === 1) {
      this.dominantPointerId = pointerId;
      this.tapStart = { ...p };
      this.lastPanPos = { ...p };
      this.isPanning = false;
      this.isPinching = false;
      this.lastPinchDistance = null;
      return;
    }

    if (this.pointers.size === 2) {
      const pts = Array.from(this.pointers.values());
      this.lastPinchDistance = this.dist(pts[0], pts[1]);
      this.isPinching = true;
      this.isPanning = false;
      this.tapStart = null;
      this.cb.onPinchStart();
    }
  }

  private handleMove(pointerId: number, p: Point): void {
    if (!this.pointers.has(pointerId)) return;
    this.pointers.set(pointerId, p);

    if (this.pointers.size >= 2) {
      this.handlePinchMove();
      return;
    }

    if (this.dominantPointerId !== pointerId) return;
    this.handlePanMove(p);
  }

  private handlePinchMove(): void {
    const pts = Array.from(this.pointers.values());
    const dist = this.dist(pts[0], pts[1]);
    if (this.lastPinchDistance !== null) {
      const delta = dist - this.lastPinchDistance;
      if (Math.abs(delta) >= this.cfg.pinchMinDeltaPx) {
        this.cb.onPinchDelta(delta);
      }
    }
    this.lastPinchDistance = dist;
    this.isPinching = true;
    this.isPanning = false;
    this.tapStart = null;
  }

  private handlePanMove(p: Point): void {
    const prev = this.lastPanPos ?? p;
    this.lastPanPos = { ...p };

    const dx = p.x - prev.x;
    const dy = p.y - prev.y;
    const distFromStart = this.tapStart ? this.dist(this.tapStart, p) : 0;

    if (!this.isPanning && distFromStart >= this.cfg.panStartThresholdPx) {
      this.isPanning = true;
      this.cb.onPanStart(p.x, p.y);
    }

    if (this.tapStart && distFromStart > this.cfg.tapMaxMovePx) {
      this.tapStart = null;
    }

    if (this.isPanning) {
      if (Math.abs(dx) >= this.cfg.panMinMovePx || Math.abs(dy) >= this.cfg.panMinMovePx) {
        this.cb.onPanMove(dx, dy, p.x, p.y);
      }
      return;
    }

    if (this.cfg.panStartThresholdPx === 0) {
      this.cb.onPanMove(dx, dy, p.x, p.y);
    }
  }

  private handleUp(pointerId: number, p: Point): void {
    if (!this.pointers.has(pointerId)) return;

    const wasDominant = this.dominantPointerId === pointerId;
    this.pointers.delete(pointerId);

    if (this.isPinching && this.pointers.size < 2) {
      this.isPinching = false;
      this.lastPinchDistance = null;
      this.cb.onPinchEnd();
    }

    if (this.pointers.size === 0) {
      this.cb.onPanEnd();
    }

    if (wasDominant) {
      this.maybeFireTap(p);
      this.resetDominantState();
    }
  }

  private handleCancel(pointerId: number): void {
    this.pointers.delete(pointerId);
    if (this.pointers.size < 2 && this.isPinching) {
      this.isPinching = false;
      this.lastPinchDistance = null;
      this.cb.onPinchEnd();
    }
    this.resetDominantState();
    this.cb.onCancel();
  }

  private maybeFireTap(p: Point): void {
    if (!this.tapStart) return;
    const elapsed = Math.max(0, p.t - this.tapStart.t);
    const dist = this.dist(this.tapStart, p);
    if (elapsed <= this.cfg.tapMaxMs && dist <= this.cfg.tapMaxMovePx) {
      this.cb.onTap(this.tapStart.x, this.tapStart.y);
    }
  }

  private resetDominantState(): void {
    this.tapStart = null;
    this.dominantPointerId = null;
    this.lastPanPos = null;
    this.isPanning = false;
  }

  private dist(a: Point, b: Point): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  private nowMs(e: GesturePointerEvent): number {
    return typeof e.timeStamp === 'number' ? e.timeStamp : Date.now();
  }
}
