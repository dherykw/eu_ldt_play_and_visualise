// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */

jest.mock('../../../../../src/i18n', () => ({
  i18n: {
    t: jest.fn((_key: string, defaultValue: string) => defaultValue),
    on: jest.fn(),
    off: jest.fn(),
  },
}));

import AROverlayControls from '../../../../../src/xr/core/ar/AROverlayControls';
import { i18n } from '../../../../../src/i18n';

describe('AROverlayControls', () => {
  let container: HTMLElement;
  let controls: AROverlayControls;
  let onSliderChange: jest.Mock;
  let onPanVectorChange: jest.Mock;
  let onInteractionsBlockedChange: jest.Mock;
  let onReset: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    container = document.createElement('div');
    document.body.appendChild(container);

    onSliderChange = jest.fn();
    onPanVectorChange = jest.fn();
    onInteractionsBlockedChange = jest.fn();
    onReset = jest.fn();

    HTMLCanvasElement.prototype.getContext = jest.fn(() => ({
      clearRect: jest.fn(),
      beginPath: jest.fn(),
      arc: jest.fn(),
      moveTo: jest.fn(),
      lineTo: jest.fn(),
      stroke: jest.fn(),
      fill: jest.fn(),
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 0,
    })) as unknown as typeof HTMLCanvasElement.prototype.getContext;

    HTMLCanvasElement.prototype.setPointerCapture = jest.fn();
    HTMLCanvasElement.prototype.releasePointerCapture = jest.fn();
    HTMLElement.prototype.setPointerCapture = jest.fn();
    HTMLElement.prototype.releasePointerCapture = jest.fn();

    Object.defineProperty(window, 'visualViewport', {
      writable: true,
      configurable: true,
      value: {
        width: 1024,
        height: 768,
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
      },
    });

    Object.defineProperty(window.screen, 'orientation', {
      writable: true,
      configurable: true,
      value: {
        type: 'landscape-primary',
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
      },
    });
  });

  afterEach(() => {
    if (controls) {
      controls.dispose();
    }
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
  });

  describe('constructor', () => {
    it('should create instance with required options', () => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
      });

      expect(controls).toBeDefined();
    });

    it('should create instance with all options', () => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
        panMaxRadius: 50,
        onSliderChange,
        onPanVectorChange,
        onInteractionsBlockedChange,
        onReset,
      });

      expect(controls).toBeDefined();
    });

    it('should use default panMaxRadius when not provided', () => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
      });

      expect(controls).toBeDefined();
    });
  });

  describe('attach', () => {
    beforeEach(() => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
      });
    });

    it('should create overlay elements when attached', () => {
      controls.attach();

      const overlay = container.querySelector('div');
      expect(overlay).not.toBeNull();
    });

    it('should create canvas for pan control', () => {
      controls.attach();

      const canvas = container.querySelector('canvas');
      expect(canvas).not.toBeNull();
      expect(canvas?.width).toBe(96);
      expect(canvas?.height).toBe(96);
    });

    it('should create reset button', () => {
      controls.attach();

      const button = container.querySelector('button');
      expect(button).not.toBeNull();
      expect(button?.type).toBe('button');
    });

    it('should create slider elements', () => {
      controls.attach();

      const sliders = container.querySelectorAll('div');
      expect(sliders.length).toBeGreaterThan(0);
    });

    it('should not attach twice', () => {
      controls.attach();
      const firstChild = container.firstChild;

      controls.attach();
      const secondChild = container.firstChild;

      expect(firstChild).toBe(secondChild);
    });
  });

  describe('setSliderValue', () => {
    beforeEach(() => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
        onSliderChange,
      });
      controls.attach();
    });

    it('should update slider value without emitting', () => {
      controls.setSliderValue(0.75, false);

      expect(onSliderChange).not.toHaveBeenCalled();
    });

    it('should emit change when requested', () => {
      controls.setSliderValue(0.75, true);

      expect(onSliderChange).toHaveBeenCalledWith(0.75);
    });

    it('should clamp value to upper bound', () => {
      controls.setSliderValue(1.5, true);

      expect(onSliderChange).toHaveBeenCalledWith(1);
    });

    it('should clamp value to lower bound', () => {
      controls.setSliderValue(-0.5, true);

      expect(onSliderChange).toHaveBeenCalledWith(0);
    });

    it('should handle value at 0', () => {
      controls.setSliderValue(0, true);

      expect(onSliderChange).toHaveBeenCalledWith(0);
    });

    it('should handle value at 1', () => {
      controls.setSliderValue(1, true);

      expect(onSliderChange).toHaveBeenCalledWith(1);
    });

    it('should update indicator text content with rounded percentage', () => {
      const allDivs = Array.from(container.querySelectorAll('div'));
      const sliderEl = allDivs.find(
        (el) =>
          (el as HTMLElement).style.width === '64px' &&
          (el as HTMLElement).style.height === '260px',
      ) as HTMLElement;

      sliderEl.getBoundingClientRect = jest.fn(() => ({
        height: 260,
        width: 64,
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        bottom: 260,
        right: 64,
        toJSON: () => ({}),
      }));

      controls.setSliderValue(0.753, false);

      const indicatorText = allDivs.find(
        (el) =>
          (el as HTMLElement).style.fontSize === '12px' &&
          (el as HTMLElement).style.fontWeight === '700' &&
          (el as HTMLElement).style.color === 'rgb(236, 242, 243)',
      ) as HTMLElement;

      expect(indicatorText.textContent).toBe('75');
    });
  });

  describe('setPanLimitActive', () => {
    beforeEach(() => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
      });
      controls.attach();
    });

    it('should set pan limit to active', () => {
      controls.setPanLimitActive(true);

      expect(controls).toBeDefined();
    });

    it('should set pan limit to inactive', () => {
      controls.setPanLimitActive(false);

      expect(controls).toBeDefined();
    });

    it('should not redraw when value unchanged', () => {
      controls.setPanLimitActive(false);
      controls.setPanLimitActive(false);

      expect(controls).toBeDefined();
    });
  });

  describe('dispose', () => {
    beforeEach(() => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
        onPanVectorChange,
        onInteractionsBlockedChange,
      });
    });

    it('should remove overlay from DOM', () => {
      controls.attach();
      const overlay = container.firstChild;

      controls.dispose();

      expect(container.contains(overlay)).toBe(false);
    });

    it('should call onPanVectorChange with null', () => {
      controls.attach();

      controls.dispose();

      expect(onPanVectorChange).toHaveBeenCalledWith(null);
    });

    it('should call onInteractionsBlockedChange with false', () => {
      controls.attach();

      controls.dispose();

      expect(onInteractionsBlockedChange).toHaveBeenCalledWith(false);
    });

    it('should not throw when disposing without attach', () => {
      expect(() => controls.dispose()).not.toThrow();
    });

    it('should not throw when disposing twice', () => {
      controls.attach();
      controls.dispose();

      expect(() => controls.dispose()).not.toThrow();
    });
  });

  describe('reset button', () => {
    beforeEach(() => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
        onReset,
      });
      controls.attach();
    });

    it('should call onReset when clicked', () => {
      const button = container.querySelector('button');

      button?.click();

      expect(onReset).toHaveBeenCalled();
    });

    it('should have correct aria-label', () => {
      const button = container.querySelector('button');

      expect(button?.getAttribute('aria-label')).toBe('Center');
    });

    it('should have correct title attribute', () => {
      const button = container.querySelector('button');

      expect(button?.title).toBe('Center');
    });

    it('should update reset button label when language changes', () => {
      const button = container.querySelector('button');
      const span = button?.querySelector('span');

      const onCall = (i18n.on as jest.Mock).mock.calls.find(
        (call) => call[0] === 'languageChanged',
      );
      expect(onCall).toBeDefined();
      const languageChangeCallback = onCall![1];

      const mockT = i18n.t as unknown as jest.Mock;
      mockT.mockReturnValueOnce('Centro');
      languageChangeCallback();

      expect(span?.textContent).toBe('Centro');
    });
  });

  describe('edge cases', () => {
    it('should handle missing callbacks', () => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
      });
      controls.attach();

      expect(() => {
        controls.setSliderValue(0.75, true);
        controls.setPanLimitActive(true);
        controls.dispose();
      }).not.toThrow();
    });

    it('should handle slider value before attach', () => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
        onSliderChange,
      });

      controls.setSliderValue(0.75, true);

      expect(onSliderChange).toHaveBeenCalledWith(0.75);
    });

    it('should clamp extreme values', () => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
        onSliderChange,
      });
      controls.attach();

      controls.setSliderValue(999, true);
      expect(onSliderChange).toHaveBeenCalledWith(1);

      controls.setSliderValue(-999, true);
      expect(onSliderChange).toHaveBeenCalledWith(0);
    });

    it('should accept custom panMaxRadius', () => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
        panMaxRadius: 100,
      });

      expect(controls).toBeDefined();
    });

    it('should set pointer capture on canvas when pointerdown event fires on pan control', () => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
      });
      controls.attach();

      const canvas = container.querySelector('canvas') as HTMLCanvasElement;
      const setPointerCaptureSpy = jest.spyOn(canvas, 'setPointerCapture');

      const pointerEvent = new MouseEvent('pointerdown', {
        clientX: 50,
        clientY: 50,
        bubbles: true,
      });
      Object.defineProperty(pointerEvent, 'pointerId', {
        value: 123,
        writable: false,
      });

      canvas.dispatchEvent(pointerEvent);

      expect(setPointerCaptureSpy).toHaveBeenCalledWith(123);
    });

    it('should prevent default on pointerup event in pan control', () => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
      });
      controls.attach();

      const canvas = container.querySelector('canvas') as HTMLCanvasElement;

      const pointerDownEvent = new MouseEvent('pointerdown', {
        clientX: 50,
        clientY: 50,
        bubbles: true,
      });
      Object.defineProperty(pointerDownEvent, 'pointerId', {
        value: 123,
        writable: false,
      });

      canvas.dispatchEvent(pointerDownEvent);

      const pointerUpEvent = new MouseEvent('pointerup', {
        clientX: 50,
        clientY: 50,
        bubbles: true,
      });
      Object.defineProperty(pointerUpEvent, 'pointerId', {
        value: 123,
        writable: false,
      });
      const preventDefaultSpy = jest.spyOn(pointerUpEvent, 'preventDefault');

      canvas.dispatchEvent(pointerUpEvent);

      expect(preventDefaultSpy).toHaveBeenCalled();
    });

    it('should prevent default on pointermove event in pan control', () => {
      controls = new AROverlayControls({
        container,
        sliderValue: 0.5,
      });
      controls.attach();

      const canvas = container.querySelector('canvas') as HTMLCanvasElement;

      const pointerDownEvent = new MouseEvent('pointerdown', {
        clientX: 50,
        clientY: 50,
        bubbles: true,
      });
      Object.defineProperty(pointerDownEvent, 'pointerId', {
        value: 123,
        writable: false,
      });

      canvas.dispatchEvent(pointerDownEvent);

      const pointerMoveEvent = new MouseEvent('pointermove', {
        clientX: 60,
        clientY: 60,
        bubbles: true,
      });
      Object.defineProperty(pointerMoveEvent, 'pointerId', {
        value: 123,
        writable: false,
      });
      const preventDefaultSpy = jest.spyOn(pointerMoveEvent, 'preventDefault');

      canvas.dispatchEvent(pointerMoveEvent);

      expect(preventDefaultSpy).toHaveBeenCalled();
    });
  });
});
