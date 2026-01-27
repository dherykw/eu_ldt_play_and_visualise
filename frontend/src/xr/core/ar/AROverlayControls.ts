import blueSliderUrl from '../../../assets/xr/ui/blue-slider.svg';
import handleUrl from '../../../assets/xr/ui/handle.svg';
import valueIndicatorUrl from '../../../assets/xr/ui/value-indicator.svg';
import yellowSliderUrl from '../../../assets/xr/ui/yellow-slider.svg';
import resetButtonUrl from '../../../assets/xr/ui/reset-button.svg';
import { i18n } from '../../../i18n';

type PanVector = { x: number; y: number };

type AROverlayControlsOptions = {
  container: HTMLElement;
  sliderValue: number;
  panMaxRadius?: number;
  onSliderChange?: (value: number) => void;
  onPanVectorChange?: (vector: PanVector | null) => void;
  onInteractionsBlockedChange?: (blocked: boolean) => void;
  onReset?: () => void;
};

export default class AROverlayControls {
  private readonly container: HTMLElement;
  private readonly onSliderChange?: (value: number) => void;
  private readonly onPanVectorChange?: (vector: PanVector | null) => void;
  private readonly onInteractionsBlockedChange?: (blocked: boolean) => void;
  private readonly onReset?: () => void;
  private readonly panMaxRadius: number;

  private overlayEl: HTMLDivElement | null = null;
  private canvasEl: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private resetButton: HTMLButtonElement | null = null;
  private sliderEl: HTMLDivElement | null = null;
  private trackTopContainer: HTMLDivElement | null = null;
  private fillContainer: HTMLDivElement | null = null;
  private yellowDot: HTMLDivElement | null = null;
  private blueDot: HTMLDivElement | null = null;
  private handle: HTMLImageElement | null = null;
  private indicator: HTMLDivElement | null = null;
  private indicatorText: HTMLDivElement | null = null;
  private indicatorTimer: number | null = null;
  private sliderValue: number;
  private panVector: PanVector | null = null;
  private panPointerId: number | null = null;
  private sliderPointerId: number | null = null;
  private orientationHintEl: HTMLDivElement | null = null;
  private orientationHandler: (() => void) | null = null;
  private visualViewport: VisualViewport | null = null;
  private screenOrientation: ScreenOrientation | null = null;
  private panLimitActive = false;

  private readonly dotSize = 4;
  private readonly dotInset = 6;
  private readonly indicatorHeight = 44;
  private readonly splitGap = 12;

  private readonly handleLanguageChange = () => {
    this.updateResetButtonLabel();
  };

  constructor(options: AROverlayControlsOptions) {
    this.container = options.container;
    this.onSliderChange = options.onSliderChange;
    this.onPanVectorChange = options.onPanVectorChange;
    this.onInteractionsBlockedChange = options.onInteractionsBlockedChange;
    this.onReset = options.onReset;
    this.panMaxRadius = options.panMaxRadius ?? 30;
    this.sliderValue = options.sliderValue;
  }

  public attach(): void {
    if (typeof document === 'undefined') return;
    if (this.overlayEl) return;

    const overlay = this.createOverlayContainer();
    const { pad, canvas } = this.createPad();
    const resetButton = this.createResetButton();
    const sliderParts = this.createSlider();

    overlay.appendChild(pad);
    overlay.appendChild(resetButton);
    overlay.appendChild(sliderParts.slider);
    this.container.appendChild(overlay);

    this.overlayEl = overlay;
    this.canvasEl = canvas;
    this.ctx = canvas.getContext('2d');
    this.resetButton = resetButton;
    this.sliderEl = sliderParts.slider;
    this.trackTopContainer = sliderParts.trackTopContainer;
    this.fillContainer = sliderParts.fillContainer;
    this.yellowDot = sliderParts.yellowDot;
    this.blueDot = sliderParts.blueDot;
    this.handle = sliderParts.handle;
    this.indicator = sliderParts.indicator;
    this.indicatorText = sliderParts.indicatorText;

    this.drawPad();
    this.ensureOrientationHint();
    this.attachPadHandlers(canvas);
    this.attachResetHandlers(resetButton);
    this.attachSliderHandlers(sliderParts.slider);
    i18n.on('languageChanged', this.handleLanguageChange);

    this.updateSliderVisuals(this.sliderValue);
    if (this.indicator) {
      this.indicator.style.opacity = '0';
    }
  }

  private createOverlayContainer(): HTMLDivElement {
    const overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.left = '0';
    overlay.style.right = '0';
    overlay.style.bottom = '0';
    overlay.style.padding = '16px 18px 18px';
    overlay.style.display = 'flex';
    overlay.style.flexDirection = 'row';
    overlay.style.alignItems = 'flex-end';
    overlay.style.justifyContent = 'space-between';
    overlay.style.gap = '16px';
    overlay.style.zIndex = '2147483645';
    overlay.style.pointerEvents = 'none';
    overlay.style.userSelect = 'none';
    overlay.style.touchAction = 'none';
    return overlay;
  }

  private createPad(): { pad: HTMLDivElement; canvas: HTMLCanvasElement } {
    const pad = document.createElement('div');
    pad.style.width = '112px';
    pad.style.height = '112px';
    pad.style.borderRadius = '50%';
    pad.style.background = 'rgba(15, 23, 42, 0.72)';
    pad.style.border = '1px solid rgba(251, 225, 134, 0.18)';
    pad.style.boxShadow = '0 10px 22px rgba(0,0,0,0.35)';
    pad.style.display = 'flex';
    pad.style.alignItems = 'center';
    pad.style.justifyContent = 'center';
    pad.style.pointerEvents = 'auto';

    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    canvas.style.width = '96px';
    canvas.style.height = '96px';
    canvas.style.cursor = 'grab';
    canvas.style.pointerEvents = 'auto';
    pad.appendChild(canvas);

    return { pad, canvas };
  }

  private createResetButton(): HTMLButtonElement {
    const button = document.createElement('button');
    const label = this.getResetLabel();
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.title = label;
    const bg = document.createElement('img');
    bg.src = resetButtonUrl;
    bg.alt = '';
    bg.style.position = 'absolute';
    bg.style.inset = '0';
    bg.style.width = '100%';
    bg.style.height = '100%';
    bg.style.objectFit = 'contain';
    bg.style.pointerEvents = 'none';
    bg.style.userSelect = 'none';

    const text = document.createElement('span');
    text.textContent = label;
    text.style.position = 'relative';
    text.style.zIndex = '1';
    text.style.pointerEvents = 'none';
    text.style.userSelect = 'none';

    button.appendChild(bg);
    button.appendChild(text);
    button.style.width = '96px';
    button.style.height = '40px';
    button.style.borderRadius = '12px';
    button.style.border = 'none';
    button.style.background = 'transparent';
    button.style.boxShadow = 'none';
    button.style.padding = '0';
    button.style.overflow = 'hidden';
    button.style.position = 'fixed';
    button.style.position = 'fixed';
    button.style.top = '16px';
    button.style.right = '16px';
    button.style.zIndex = '2147483646';
    button.style.pointerEvents = 'auto';
    button.style.userSelect = 'none';
    button.style.touchAction = 'none';
    button.style.cursor = 'pointer';
    button.style.display = 'grid';
    button.style.placeItems = 'center';
    button.style.color = '#FFFFFF';
    button.style.fontFamily = 'Inter, system-ui, -apple-system, Segoe UI, sans-serif';
    button.style.fontWeight = '700';
    button.style.fontSize = '20px';
    button.style.letterSpacing = '0';
    return button;
  }

  private createSlider(): {
    slider: HTMLDivElement;
    trackTopContainer: HTMLDivElement;
    fillContainer: HTMLDivElement;
    yellowDot: HTMLDivElement;
    blueDot: HTMLDivElement;
    handle: HTMLImageElement;
    indicator: HTMLDivElement;
    indicatorText: HTMLDivElement;
  } {
    const slider = document.createElement('div');
    const sliderHeight = 260;
    const sliderWidth = 64;
    const indicatorWidth = 48;
    const dotSize = this.dotSize;
    const dotInset = this.dotInset;
    const trackWidth = 18;
    slider.style.width = `${sliderWidth}px`;
    slider.style.height = `${sliderHeight}px`;
    slider.style.position = 'relative';
    slider.style.display = 'flex';
    slider.style.alignItems = 'stretch';
    slider.style.justifyContent = 'center';
    slider.style.pointerEvents = 'auto';
    slider.style.touchAction = 'none';
    slider.style.userSelect = 'none';
    slider.style.marginLeft = 'auto';

    const trackTopContainer = document.createElement('div');
    trackTopContainer.style.position = 'absolute';
    trackTopContainer.style.left = '50%';
    trackTopContainer.style.top = '0';
    trackTopContainer.style.width = `${trackWidth}px`;
    trackTopContainer.style.transform = 'translateX(-50%)';
    trackTopContainer.style.height = '100%';
    trackTopContainer.style.overflow = 'hidden';
    trackTopContainer.style.pointerEvents = 'none';

    const trackTop = document.createElement('img');
    trackTop.src = yellowSliderUrl;
    trackTop.alt = '';
    trackTop.style.position = 'absolute';
    trackTop.style.left = '0';
    trackTop.style.top = '0';
    trackTop.style.width = `${trackWidth}px`;
    trackTop.style.height = `${sliderHeight}px`;
    trackTop.style.display = 'block';
    trackTop.style.pointerEvents = 'none';
    trackTopContainer.appendChild(trackTop);

    const fillContainer = document.createElement('div');
    fillContainer.style.position = 'absolute';
    fillContainer.style.left = '50%';
    fillContainer.style.bottom = '0';
    fillContainer.style.width = `${trackWidth}px`;
    fillContainer.style.transform = 'translateX(-50%)';
    fillContainer.style.height = '0px';
    fillContainer.style.overflow = 'hidden';
    fillContainer.style.pointerEvents = 'none';

    const fill = document.createElement('img');
    fill.src = blueSliderUrl;
    fill.alt = '';
    fill.style.position = 'absolute';
    fill.style.left = '0';
    fill.style.bottom = '0';
    fill.style.width = `${trackWidth}px`;
    fill.style.height = `${sliderHeight}px`;
    fill.style.display = 'block';
    fill.style.pointerEvents = 'none';
    fillContainer.appendChild(fill);

    const yellowDot = document.createElement('div');
    yellowDot.style.position = 'absolute';
    yellowDot.style.left = '50%';
    yellowDot.style.top = `${dotInset}px`;
    yellowDot.style.width = `${dotSize}px`;
    yellowDot.style.height = `${dotSize}px`;
    yellowDot.style.transform = 'translateX(-50%)';
    yellowDot.style.borderRadius = '50%';
    yellowDot.style.background = '#004494';
    yellowDot.style.pointerEvents = 'none';
    yellowDot.style.opacity = '1';

    const blueDot = document.createElement('div');
    blueDot.style.position = 'absolute';
    blueDot.style.left = '50%';
    blueDot.style.bottom = `${dotInset}px`;
    blueDot.style.width = `${dotSize}px`;
    blueDot.style.height = `${dotSize}px`;
    blueDot.style.transform = 'translateX(-50%)';
    blueDot.style.borderRadius = '50%';
    blueDot.style.background = '#FBE186';
    blueDot.style.pointerEvents = 'none';
    blueDot.style.opacity = '1';

    const handle = document.createElement('img');
    handle.src = handleUrl;
    handle.alt = '';
    handle.style.position = 'absolute';
    handle.style.left = '50%';
    handle.style.width = '48px';
    handle.style.height = '8px';
    handle.style.transform = 'translateX(-50%)';
    handle.style.pointerEvents = 'none';

    const indicator = document.createElement('div');
    indicator.style.position = 'absolute';
    indicator.style.left = `${-(indicatorWidth + 10)}px`;
    indicator.style.width = `${indicatorWidth}px`;
    indicator.style.height = `${this.indicatorHeight}px`;
    indicator.style.display = 'flex';
    indicator.style.alignItems = 'center';
    indicator.style.justifyContent = 'center';
    indicator.style.pointerEvents = 'none';
    indicator.style.opacity = '0';
    indicator.style.transition = 'opacity 180ms ease';

    const indicatorBg = document.createElement('img');
    indicatorBg.src = valueIndicatorUrl;
    indicatorBg.alt = '';
    indicatorBg.style.position = 'absolute';
    indicatorBg.style.left = '0';
    indicatorBg.style.top = '0';
    indicatorBg.style.width = '100%';
    indicatorBg.style.height = '100%';
    indicatorBg.style.pointerEvents = 'none';

    const indicatorText = document.createElement('div');
    indicatorText.style.position = 'relative';
    indicatorText.style.fontFamily = 'Inter, system-ui, -apple-system, Segoe UI, sans-serif';
    indicatorText.style.fontWeight = '700';
    indicatorText.style.fontSize = '12px';
    indicatorText.style.lineHeight = '1';
    indicatorText.style.color = '#ECF2F3';
    indicatorText.style.pointerEvents = 'none';

    indicator.appendChild(indicatorBg);
    indicator.appendChild(indicatorText);

    slider.appendChild(trackTopContainer);
    slider.appendChild(fillContainer);
    slider.appendChild(yellowDot);
    slider.appendChild(blueDot);
    slider.appendChild(handle);
    slider.appendChild(indicator);

    return {
      slider,
      trackTopContainer,
      fillContainer,
      yellowDot,
      blueDot,
      handle,
      indicator,
      indicatorText,
    };
  }

  public dispose(): void {
    if (this.indicatorTimer !== null && typeof window !== 'undefined') {
      try {
        window.clearTimeout(this.indicatorTimer);
      } catch {
        // ignore
      }
    }
    this.indicatorTimer = null;
    i18n.off('languageChanged', this.handleLanguageChange);

    if (this.orientationHintEl?.parentElement) {
      this.orientationHintEl.parentElement.removeChild(this.orientationHintEl);
    }
    this.orientationHintEl = null;
    if (this.orientationHandler && typeof window !== 'undefined') {
      window.removeEventListener('resize', this.orientationHandler);
      window.removeEventListener('orientationchange', this.orientationHandler as EventListener);
    }
    if (this.visualViewport && this.orientationHandler) {
      this.visualViewport.removeEventListener('resize', this.orientationHandler);
    }
    if (this.screenOrientation && this.orientationHandler) {
      this.screenOrientation.removeEventListener(
        'change',
        this.orientationHandler as EventListener,
      );
    }
    this.orientationHandler = null;
    this.visualViewport = null;
    this.screenOrientation = null;
    this.onInteractionsBlockedChange?.(false);

    if (this.overlayEl?.parentElement) {
      this.overlayEl.parentElement.removeChild(this.overlayEl);
    }

    this.overlayEl = null;
    this.canvasEl = null;
    this.ctx = null;
    this.resetButton = null;
    this.sliderEl = null;
    this.trackTopContainer = null;
    this.fillContainer = null;
    this.yellowDot = null;
    this.blueDot = null;
    this.handle = null;
    this.indicator = null;
    this.indicatorText = null;
    this.panPointerId = null;
    this.sliderPointerId = null;
    this.panVector = null;
    this.onPanVectorChange?.(null);
  }

  private getResetLabel(): string {
    return i18n.t('common.center', 'Center');
  }

  private updateResetButtonLabel(): void {
    if (!this.resetButton) return;
    const label = this.getResetLabel();
    this.resetButton.setAttribute('aria-label', label);
    this.resetButton.title = label;
    const span = this.resetButton.querySelector('span');
    if (span) {
      span.textContent = label;
    }
  }

  public setSliderValue(value: number, emit: boolean = false): void {
    const clamped = Math.max(0, Math.min(1, value));
    this.sliderValue = clamped;
    this.updateSliderVisuals(clamped);
    if (emit) {
      this.onSliderChange?.(clamped);
    }
  }

  public setPanLimitActive(active: boolean): void {
    const next = Boolean(active);
    if (next === this.panLimitActive) return;
    this.panLimitActive = next;
    this.drawPad();
  }

  private attachPadHandlers(canvas: HTMLCanvasElement): void {
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        this.panPointerId = e.pointerId;
        canvas.style.cursor = 'grabbing';
        this.updatePanVectorFromPointer(e);
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        try {
          e.stopPropagation();
        } catch {
          // ignore
        }
        e.preventDefault();
      },
      { passive: false },
    );

    canvas.addEventListener(
      'pointermove',
      (e) => {
        if (this.panPointerId !== e.pointerId) return;
        this.updatePanVectorFromPointer(e);
        try {
          e.stopPropagation();
        } catch {
          // ignore
        }
        e.preventDefault();
      },
      { passive: false },
    );

    const endPan = (e: PointerEvent): void => {
      if (this.panPointerId !== e.pointerId) return;
      this.panPointerId = null;
      this.setPanVector(null);
      canvas.style.cursor = 'grab';
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      try {
        e.stopPropagation();
      } catch {
        // ignore
      }
      e.preventDefault();
    };

    canvas.addEventListener('pointerup', endPan, { passive: false });
    canvas.addEventListener('pointercancel', endPan, { passive: false });
  }

  private attachResetHandlers(button: HTMLButtonElement): void {
    button.addEventListener(
      'pointerdown',
      (e) => {
        try {
          e.stopPropagation();
        } catch {
          // ignore
        }
        e.preventDefault();
      },
      { passive: false },
    );

    button.addEventListener(
      'click',
      (e) => {
        this.onReset?.();
        try {
          e.stopPropagation();
        } catch {
          // ignore
        }
        e.preventDefault();
      },
      { passive: false },
    );
  }

  private attachSliderHandlers(slider: HTMLDivElement): void {
    const setSliderFromPointer = (e: PointerEvent): void => {
      const rect = slider.getBoundingClientRect();
      const localY = Math.min(rect.bottom, Math.max(rect.top, e.clientY));
      const t = (rect.bottom - localY) / Math.max(1, rect.height);
      this.setSliderValue(t, true);
      this.showIndicator();
    };

    slider.addEventListener(
      'pointerdown',
      (e) => {
        this.sliderPointerId = e.pointerId;
        try {
          slider.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        setSliderFromPointer(e);
        try {
          e.stopPropagation();
        } catch {
          // ignore
        }
        e.preventDefault();
      },
      { passive: false },
    );

    slider.addEventListener(
      'pointermove',
      (e) => {
        if (this.sliderPointerId !== e.pointerId) return;
        setSliderFromPointer(e);
        try {
          e.stopPropagation();
        } catch {
          // ignore
        }
        e.preventDefault();
      },
      { passive: false },
    );

    const endSlider = (e: PointerEvent): void => {
      if (this.sliderPointerId !== e.pointerId) return;
      this.sliderPointerId = null;
      try {
        slider.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      try {
        e.stopPropagation();
      } catch {
        // ignore
      }
      e.preventDefault();
    };

    slider.addEventListener('pointerup', endSlider, { passive: false });
    slider.addEventListener('pointercancel', endSlider, { passive: false });
  }

  private showIndicator(): void {
    if (!this.indicator) return;
    this.indicator.style.opacity = '1';
    if (this.indicatorTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.indicatorTimer);
    }
    if (typeof window === 'undefined') return;
    this.indicatorTimer = window.setTimeout(() => {
      if (this.indicator) {
        this.indicator.style.opacity = '0';
      }
      this.indicatorTimer = null;
    }, 1200);
  }

  private updateSliderVisuals(value: number): void {
    if (!this.sliderEl) return;
    if (!this.trackTopContainer || !this.fillContainer) return;
    if (!this.yellowDot || !this.blueDot) return;
    if (!this.handle || !this.indicator || !this.indicatorText) return;

    const clamped = Math.max(0, Math.min(1, value));
    const heightPx = this.sliderEl.getBoundingClientRect().height;
    if (!Number.isFinite(heightPx) || heightPx <= 0) return;

    const handleY = heightPx - heightPx * clamped;
    const topHeight = Math.max(0, handleY - this.splitGap / 2);
    const bottomHeight = Math.max(0, heightPx - handleY - this.splitGap / 2);
    this.trackTopContainer.style.height = `${topHeight}px`;
    this.fillContainer.style.height = `${bottomHeight}px`;
    this.yellowDot.style.opacity = topHeight > this.dotInset + this.dotSize ? '1' : '0';
    this.blueDot.style.opacity = bottomHeight > this.dotInset + this.dotSize ? '1' : '0';
    this.handle.style.top = `${handleY - this.handle.offsetHeight / 2}px`;
    this.indicator.style.top = `${handleY - this.indicatorHeight / 2}px`;
    this.indicatorText.textContent = String(Math.round(clamped * 100));
  }

  private updatePanVectorFromPointer(e: PointerEvent): void {
    const canvas = this.canvasEl;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = e.clientX - centerX;
    const dy = e.clientY - centerY;

    const dist = Math.sqrt(dx * dx + dy * dy);
    const maxR = Math.max(1, this.panMaxRadius);
    const norm = dist > 0 ? Math.min(1, dist / maxR) : 0;
    const scale = dist > 0 ? (norm * maxR) / dist : 0;

    this.setPanVector({ x: (dx * scale) / maxR, y: (dy * scale) / maxR });
  }

  private setPanVector(vector: PanVector | null): void {
    this.panVector = vector;
    this.drawPad();
    this.onPanVectorChange?.(vector);
  }

  private drawPad(): void {
    const ctx = this.ctx;
    const canvas = this.canvasEl;
    if (!ctx || !canvas) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = this.panLimitActive ? '#FBBF24' : '#FBE186';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2, 10);
    ctx.lineTo(w / 2, h - 10);
    ctx.moveTo(10, h / 2);
    ctx.lineTo(w - 10, h / 2);
    ctx.stroke();

    ctx.strokeStyle = this.panLimitActive
      ? 'rgba(251, 191, 36, 0.65)'
      : 'rgba(251, 225, 134, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, this.panMaxRadius + 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#004494';
    const centerX = w / 2;
    const centerY = h / 2;
    let knobX = centerX;
    let knobY = centerY;
    if (this.panVector) {
      knobX = centerX + this.panVector.x * this.panMaxRadius;
      knobY = centerY + this.panVector.y * this.panMaxRadius;
    }

    ctx.beginPath();
    ctx.arc(knobX, knobY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.panLimitActive ? '#FBBF24' : '#FBE186';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  private ensureOrientationHint(): void {
    if (typeof document === 'undefined') return;

    const hint = document.createElement('div');
    hint.style.position = 'fixed';
    hint.style.inset = '0';
    hint.style.display = 'none';
    hint.style.alignItems = 'center';
    hint.style.justifyContent = 'center';
    hint.style.background = 'rgba(0, 0, 0, 0.5)';
    hint.style.zIndex = '2147483647';
    hint.style.pointerEvents = 'none';
    hint.style.touchAction = 'none';
    hint.innerHTML = `
      <div class="xr-rotate-card">
        <div class="xr-rotate-icon">
          <svg width="56" height="56" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="16" y="6" width="24" height="44" rx="6" stroke="#ECF2F3" stroke-width="3"/>
            <rect x="18" y="10" width="20" height="34" rx="3" fill="#ECF2F3" opacity="0.12"/>
            <circle cx="28" cy="46" r="2" fill="#ECF2F3"/>
          </svg>
        </div>
        <div class="xr-rotate-text">Rotate device</div>
      </div>
    `;
    this.container.appendChild(hint);
    this.orientationHintEl = hint;

    if (!document.getElementById('xr-rotate-style')) {
      const styleEl = document.createElement('style');
      styleEl.id = 'xr-rotate-style';
      styleEl.textContent = `
        .xr-rotate-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          padding: 16px 18px;
          border-radius: 14px;
          background: rgba(15, 23, 42, 0.8);
          border: 1px solid rgba(255,255,255,0.12);
          box-shadow: 0 10px 24px rgba(0,0,0,0.35);
          color: #ECF2F3;
          font-family: Inter, system-ui, -apple-system, Segoe UI, sans-serif;
          font-weight: 600;
          font-size: 14px;
        }
        .xr-rotate-icon {
          width: 56px;
          height: 56px;
          display: grid;
          place-items: center;
          animation: xr-rotate-pulse 1.6s ease-in-out infinite;
        }
        @keyframes xr-rotate-pulse {
          0% { transform: rotate(0deg); opacity: 0.7; }
          50% { transform: rotate(90deg); opacity: 1; }
          100% { transform: rotate(0deg); opacity: 0.7; }
        }
      `;
      document.head.appendChild(styleEl);
    }

    const updateOrientationHint = (): void => {
      if (!this.orientationHintEl) return;
      const viewport = typeof window !== 'undefined' ? window.visualViewport : null;
      const orientation = typeof window !== 'undefined' ? window.screen?.orientation : null;
      let isPortrait: boolean;
      if (viewport) {
        isPortrait = viewport.height > viewport.width;
      } else if (orientation?.type) {
        isPortrait = orientation.type.startsWith('portrait');
      } else {
        isPortrait = typeof window !== 'undefined' && window.innerHeight > window.innerWidth;
      }
      this.orientationHintEl.style.display = isPortrait ? 'flex' : 'none';
      this.orientationHintEl.style.pointerEvents = isPortrait ? 'auto' : 'none';
      this.onInteractionsBlockedChange?.(isPortrait);
    };
    this.orientationHandler = updateOrientationHint;
    this.visualViewport = typeof window !== 'undefined' ? window.visualViewport : null;
    this.screenOrientation = typeof window !== 'undefined' ? window.screen?.orientation : null;
    window.addEventListener('resize', updateOrientationHint);
    window.addEventListener('orientationchange', updateOrientationHint as EventListener);
    this.visualViewport?.addEventListener('resize', updateOrientationHint);
    this.screenOrientation?.addEventListener('change', updateOrientationHint as EventListener);
    updateOrientationHint();
  }
}
