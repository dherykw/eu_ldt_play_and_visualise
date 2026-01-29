// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

export type GesturePointerPhase = 'down' | 'move' | 'up' | 'cancel' | 'lostcapture';

export type GesturePointerEvent = {
  phase: GesturePointerPhase;
  pointerId: number;
  clientX: number;
  clientY: number;
  localX: number;
  localY: number;
  timeStamp: number;
  pointerType: string;
  isPrimary: boolean;
};

export type GestureSurfaceOptions = {
  applyHardening?: boolean;

  windowSafetyNet?: boolean;

  consumeEvents?: boolean;

  extraElements?: HTMLElement[];

  coordinateSpaceEl?: HTMLElement | null;

  includeWindow?: boolean;
};

type Listener = (e: GesturePointerEvent) => void;

type GesturePointerEventWithFlag = PointerEvent & { __xrGestureHandled?: boolean };

export default class GestureInputSurface {
  private readonly primaryEl: HTMLElement;
  private readonly elements: HTMLElement[];
  private readonly coordinateEl: HTMLElement | null;
  private readonly options: Required<GestureSurfaceOptions>;
  private readonly listener: Listener;

  private readonly boundDown: (e: PointerEvent) => void;
  private readonly boundMove: (e: PointerEvent) => void;
  private readonly boundUp: (e: PointerEvent) => void;
  private readonly boundCancel: (e: PointerEvent) => void;
  private readonly boundLost: (e: PointerEvent) => void;
  private isAttached = false;

  constructor(el: HTMLElement, listener: Listener, options?: GestureSurfaceOptions) {
    this.primaryEl = el;
    this.listener = listener;

    this.options = {
      applyHardening: options?.applyHardening ?? true,
      windowSafetyNet: options?.windowSafetyNet ?? true,
      consumeEvents: options?.consumeEvents ?? true,
      extraElements: options?.extraElements ?? [],
      coordinateSpaceEl: options?.coordinateSpaceEl ?? el,
      includeWindow: options?.includeWindow ?? false,
    };

    const extras = (this.options.extraElements ?? []).filter(Boolean);
    this.elements = [this.primaryEl, ...extras].filter(Boolean);
    this.coordinateEl = this.options.coordinateSpaceEl ?? this.primaryEl;

    this.boundDown = (e) => this.handlePointer(e, 'down');
    this.boundMove = (e) => this.handlePointer(e, 'move');
    this.boundUp = (e) => this.handlePointer(e, 'up');
    this.boundCancel = (e) => this.handlePointer(e, 'cancel');
    this.boundLost = (e) => this.handlePointer(e, 'lostcapture');
  }

  public attach(): void {
    if (this.isAttached) return;
    this.isAttached = true;

    if (this.options.applyHardening) {
      this.elements.forEach((el) => this.applySurfaceHardening(el));
    }

    this.elements.forEach((el) => {
      el.addEventListener('pointerdown', this.boundDown, { passive: false });
      el.addEventListener('pointermove', this.boundMove, { passive: false });
      el.addEventListener('pointerup', this.boundUp, { passive: false });
      el.addEventListener('pointercancel', this.boundCancel, { passive: false });
      el.addEventListener('lostpointercapture', this.boundLost, { passive: false });
    });

    if (this.options.includeWindow) {
      window.addEventListener('pointerdown', this.boundDown, { passive: false });
      window.addEventListener('pointermove', this.boundMove, { passive: false });
      window.addEventListener('pointerup', this.boundUp, { passive: false });
      window.addEventListener('pointercancel', this.boundCancel, { passive: false });
    } else if (this.options.windowSafetyNet) {
      window.addEventListener('pointerup', this.boundUp, { passive: false });
      window.addEventListener('pointercancel', this.boundCancel, { passive: false });
    }
  }

  public detach(): void {
    if (!this.isAttached) return;
    this.isAttached = false;

    this.elements.forEach((el) => {
      el.removeEventListener('pointerdown', this.boundDown);
      el.removeEventListener('pointermove', this.boundMove);
      el.removeEventListener('pointerup', this.boundUp);
      el.removeEventListener('pointercancel', this.boundCancel);
      el.removeEventListener('lostpointercapture', this.boundLost);
    });

    if (this.options.includeWindow) {
      window.removeEventListener('pointerdown', this.boundDown);
      window.removeEventListener('pointermove', this.boundMove);
      window.removeEventListener('pointerup', this.boundUp);
      window.removeEventListener('pointercancel', this.boundCancel);
    } else if (this.options.windowSafetyNet) {
      window.removeEventListener('pointerup', this.boundUp);
      window.removeEventListener('pointercancel', this.boundCancel);
    }
  }

  public dispose(): void {
    this.detach();
  }

  private handlePointer(e: PointerEvent, phase: GesturePointerPhase): void {
    const event = e as GesturePointerEventWithFlag;
    if (event.__xrGestureHandled) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest?.('[data-xr-gesture-skip]')) {
      event.__xrGestureHandled = true;
      return;
    }
    event.__xrGestureHandled = true;

    if (phase === 'down') {
      try {
        this.primaryEl.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    if (phase === 'up' || phase === 'cancel' || phase === 'lostcapture') {
      try {
        this.primaryEl.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    const rect = this.coordinateEl?.getBoundingClientRect();
    const localX = rect ? e.clientX - rect.left : e.clientX;
    const localY = rect ? e.clientY - rect.top : e.clientY;

    this.listener({
      phase,
      pointerId: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
      localX,
      localY,
      timeStamp: typeof e.timeStamp === 'number' ? e.timeStamp : Date.now(),
      pointerType: e.pointerType ?? 'unknown',
      isPrimary: e.isPrimary ?? true,
    });

    if (this.options.consumeEvents) {
      try {
        e.preventDefault();
      } catch {
        // ignore
      }
    }
  }

  private applySurfaceHardening(element: HTMLElement): void {
    element.style.touchAction = 'none';
    element.style.setProperty('overscroll-behavior', 'none');
    (element.style as unknown as { overscrollBehavior: string }).overscrollBehavior = 'none';

    element.style.userSelect = 'none';
    element.style.setProperty('-webkit-user-select', 'none');
    element.style.setProperty('-webkit-touch-callout', 'none');
    element.style.setProperty('-webkit-tap-highlight-color', 'transparent');
    (element.style as unknown as { webkitUserSelect: string }).webkitUserSelect = 'none';
    (element.style as unknown as { webkitTouchCallout: string }).webkitTouchCallout = 'none';
    (element.style as unknown as { webkitTapHighlightColor: string }).webkitTapHighlightColor =
      'transparent';
  }
}
