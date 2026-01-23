/* eslint-disable */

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
  /**
   * Apply CSS/runtime flags to prevent browser from stealing touch gestures.
   */
  applyHardening?: boolean;

  /**
   * Attach window listeners for up/cancel as a safety net (recommended).
   * Prevents gesture getting "stuck" if finger leaves the element.
   */
  windowSafetyNet?: boolean;

  /**
   * If true, calls preventDefault for all pointer events.
   * Recommended for AR gestures where scroll/zoom must never happen.
   */
  consumeEvents?: boolean;

  /**
   * Additional elements that should feed the same gesture stream (fallbacks).
   */
  extraElements?: HTMLElement[];

  /**
   * Element used to compute local coordinates.
   */
  coordinateSpaceEl?: HTMLElement | null;

  /**
   * Attach full pointer listeners to window (legacy fallback).
   */
  includeWindow?: boolean;
};

type Listener = (e: GesturePointerEvent) => void;

export default class GestureInputSurface {
  private primaryEl: HTMLElement;
  private elements: HTMLElement[];
  private coordinateEl: HTMLElement | null;
  private options: Required<GestureSurfaceOptions>;
  private listener: Listener;

  private boundDown: (e: PointerEvent) => void;
  private boundMove: (e: PointerEvent) => void;
  private boundUp: (e: PointerEvent) => void;
  private boundCancel: (e: PointerEvent) => void;
  private boundLost: (e: PointerEvent) => void;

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
      el.addEventListener('lostpointercapture', this.boundLost as any, { passive: false });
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
      el.removeEventListener('pointerdown', this.boundDown as any);
      el.removeEventListener('pointermove', this.boundMove as any);
      el.removeEventListener('pointerup', this.boundUp as any);
      el.removeEventListener('pointercancel', this.boundCancel as any);
      el.removeEventListener('lostpointercapture', this.boundLost as any);
    });

    if (this.options.includeWindow) {
      window.removeEventListener('pointerdown', this.boundDown as any);
      window.removeEventListener('pointermove', this.boundMove as any);
      window.removeEventListener('pointerup', this.boundUp as any);
      window.removeEventListener('pointercancel', this.boundCancel as any);
    } else if (this.options.windowSafetyNet) {
      window.removeEventListener('pointerup', this.boundUp as any);
      window.removeEventListener('pointercancel', this.boundCancel as any);
    }
  }

  public dispose(): void {
    this.detach();
  }

  private handlePointer(e: PointerEvent, phase: GesturePointerPhase): void {
    if ((e as any).__xrGestureHandled) return;
    (e as any).__xrGestureHandled = true;

    if (phase === 'down') {
      try {
        this.primaryEl.setPointerCapture(e.pointerId);
      } catch (_) {}
    }

    if (phase === 'up' || phase === 'cancel' || phase === 'lostcapture') {
      try {
        this.primaryEl.releasePointerCapture(e.pointerId);
      } catch (_) {}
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
      pointerType: (e as any).pointerType ?? 'unknown',
      isPrimary: (e as any).isPrimary ?? true,
    });

    if (this.options.consumeEvents) {
      try {
        e.preventDefault();
      } catch (_) {}
    }
  }

  private applySurfaceHardening(element: HTMLElement): void {
    element.style.touchAction = 'none';
    (element.style as any).overscrollBehavior = 'none';

    element.style.userSelect = 'none';
    (element.style as any).webkitUserSelect = 'none';
    (element.style as any).webkitTouchCallout = 'none';
    (element.style as any).webkitTapHighlightColor = 'transparent';
  }
}
