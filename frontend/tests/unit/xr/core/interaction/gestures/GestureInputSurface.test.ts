// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */

import GestureInputSurface, {
  GesturePointerEvent,
  GestureSurfaceOptions,
} from '../../../../../../src/xr/core/interaction/gestures/GestureInputSurface';

class MockPointerEvent extends Event {
  pointerId: number;
  clientX: number;
  clientY: number;
  pointerType: string;
  isPrimary: boolean;

  constructor(type: string, eventInitDict?: PointerEventInit) {
    super(type, eventInitDict);
    this.pointerId = eventInitDict?.pointerId ?? 0;
    this.clientX = eventInitDict?.clientX ?? 0;
    this.clientY = eventInitDict?.clientY ?? 0;
    this.pointerType = eventInitDict?.pointerType ?? 'mouse';
    this.isPrimary = eventInitDict?.isPrimary ?? true;
  }
}

(global as unknown as { PointerEvent: typeof MockPointerEvent }).PointerEvent = MockPointerEvent;

describe('GestureInputSurface', () => {
  let element: HTMLElement;
  let listener: jest.Mock<void, [GesturePointerEvent]>;
  let surface: GestureInputSurface;

  beforeEach(() => {
    element = document.createElement('div');
    element.style.width = '500px';
    element.style.height = '500px';
    document.body.appendChild(element);

    jest.spyOn(element, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 100,
      width: 500,
      height: 500,
      right: 600,
      bottom: 600,
      x: 100,
      y: 100,
      toJSON: jest.fn(),
    });

    element.setPointerCapture = jest.fn();
    element.releasePointerCapture = jest.fn();

    listener = jest.fn();
  });

  afterEach(() => {
    if (surface) {
      surface.dispose();
    }
    document.body.removeChild(element);
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with default options', () => {
      surface = new GestureInputSurface(element, listener);

      expect(surface).toBeDefined();
    });

    it('should initialize with custom options', () => {
      const options: GestureSurfaceOptions = {
        applyHardening: false,
        windowSafetyNet: false,
        consumeEvents: false,
        extraElements: [],
        coordinateSpaceEl: null,
        includeWindow: false,
      };

      surface = new GestureInputSurface(element, listener, options);

      expect(surface).toBeDefined();
    });

    it('should accept extra elements', () => {
      const extraEl = document.createElement('div');
      document.body.appendChild(extraEl);

      const options: GestureSurfaceOptions = {
        extraElements: [extraEl],
      };

      surface = new GestureInputSurface(element, listener, options);

      expect(surface).toBeDefined();

      document.body.removeChild(extraEl);
    });

    it('should filter falsy values from extra elements', () => {
      const options: GestureSurfaceOptions = {
        extraElements: [null, undefined] as unknown as HTMLElement[],
      };

      surface = new GestureInputSurface(element, listener, options);

      expect(surface).toBeDefined();
    });

    it('should set custom coordinate space element', () => {
      const coordEl = document.createElement('div');
      document.body.appendChild(coordEl);

      jest.spyOn(coordEl, 'getBoundingClientRect').mockReturnValue({
        left: 50,
        top: 50,
        width: 300,
        height: 300,
        right: 350,
        bottom: 350,
        x: 50,
        y: 50,
        toJSON: jest.fn(),
      });

      const options: GestureSurfaceOptions = {
        coordinateSpaceEl: coordEl,
      };

      surface = new GestureInputSurface(element, listener, options);

      expect(surface).toBeDefined();

      document.body.removeChild(coordEl);
    });
  });

  describe('attach', () => {
    beforeEach(() => {
      surface = new GestureInputSurface(element, listener);
    });

    it('should attach event listeners to element', () => {
      const addEventListenerSpy = jest.spyOn(element, 'addEventListener');

      surface.attach();

      expect(addEventListenerSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function), {
        passive: false,
      });
      expect(addEventListenerSpy).toHaveBeenCalledWith('pointermove', expect.any(Function), {
        passive: false,
      });
      expect(addEventListenerSpy).toHaveBeenCalledWith('pointerup', expect.any(Function), {
        passive: false,
      });
      expect(addEventListenerSpy).toHaveBeenCalledWith('pointercancel', expect.any(Function), {
        passive: false,
      });
      expect(addEventListenerSpy).toHaveBeenCalledWith('lostpointercapture', expect.any(Function), {
        passive: false,
      });
    });

    it('should attach window safety net listeners by default', () => {
      const windowAddSpy = jest.spyOn(window, 'addEventListener');

      surface.attach();

      expect(windowAddSpy).toHaveBeenCalledWith('pointerup', expect.any(Function), {
        passive: false,
      });
      expect(windowAddSpy).toHaveBeenCalledWith('pointercancel', expect.any(Function), {
        passive: false,
      });
    });

    it('should not attach window safety net when disabled', () => {
      surface.dispose();
      surface = new GestureInputSurface(element, listener, { windowSafetyNet: false });

      const windowAddSpy = jest.spyOn(window, 'addEventListener');

      surface.attach();

      expect(windowAddSpy).not.toHaveBeenCalled();
    });

    it('should attach all window listeners when includeWindow is true', () => {
      surface.dispose();
      surface = new GestureInputSurface(element, listener, { includeWindow: true });

      const windowAddSpy = jest.spyOn(window, 'addEventListener');

      surface.attach();

      expect(windowAddSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function), {
        passive: false,
      });
      expect(windowAddSpy).toHaveBeenCalledWith('pointermove', expect.any(Function), {
        passive: false,
      });
      expect(windowAddSpy).toHaveBeenCalledWith('pointerup', expect.any(Function), {
        passive: false,
      });
      expect(windowAddSpy).toHaveBeenCalledWith('pointercancel', expect.any(Function), {
        passive: false,
      });
    });

    it('should not attach twice if already attached', () => {
      const addEventListenerSpy = jest.spyOn(element, 'addEventListener');

      surface.attach();
      const firstCallCount = addEventListenerSpy.mock.calls.length;

      surface.attach();
      const secondCallCount = addEventListenerSpy.mock.calls.length;

      expect(firstCallCount).toBe(secondCallCount);
    });

    it('should apply surface hardening when enabled', () => {
      surface.attach();

      expect(element.style.touchAction).toBe('none');
      expect(element.style.userSelect).toBe('none');
    });

    it('should not apply surface hardening when disabled', () => {
      surface.dispose();
      surface = new GestureInputSurface(element, listener, { applyHardening: false });

      surface.attach();

      expect(element.style.touchAction).not.toBe('none');
    });

    it('should attach listeners to extra elements', () => {
      surface.dispose();

      const extraEl = document.createElement('div');
      document.body.appendChild(extraEl);

      surface = new GestureInputSurface(element, listener, { extraElements: [extraEl] });

      const extraAddSpy = jest.spyOn(extraEl, 'addEventListener');

      surface.attach();

      expect(extraAddSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function), {
        passive: false,
      });
      expect(extraAddSpy).toHaveBeenCalledWith('pointermove', expect.any(Function), {
        passive: false,
      });

      document.body.removeChild(extraEl);
    });
  });

  describe('detach', () => {
    beforeEach(() => {
      surface = new GestureInputSurface(element, listener);
      surface.attach();
    });

    it('should remove event listeners from element', () => {
      const removeEventListenerSpy = jest.spyOn(element, 'removeEventListener');

      surface.detach();

      expect(removeEventListenerSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function));
      expect(removeEventListenerSpy).toHaveBeenCalledWith('pointermove', expect.any(Function));
      expect(removeEventListenerSpy).toHaveBeenCalledWith('pointerup', expect.any(Function));
      expect(removeEventListenerSpy).toHaveBeenCalledWith('pointercancel', expect.any(Function));
      expect(removeEventListenerSpy).toHaveBeenCalledWith(
        'lostpointercapture',
        expect.any(Function),
      );
    });

    it('should remove window safety net listeners', () => {
      const windowRemoveSpy = jest.spyOn(window, 'removeEventListener');

      surface.detach();

      expect(windowRemoveSpy).toHaveBeenCalledWith('pointerup', expect.any(Function));
      expect(windowRemoveSpy).toHaveBeenCalledWith('pointercancel', expect.any(Function));
    });

    it('should remove all window listeners when includeWindow is true', () => {
      surface.detach();
      surface = new GestureInputSurface(element, listener, { includeWindow: true });
      surface.attach();

      const windowRemoveSpy = jest.spyOn(window, 'removeEventListener');

      surface.detach();

      expect(windowRemoveSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function));
      expect(windowRemoveSpy).toHaveBeenCalledWith('pointermove', expect.any(Function));
      expect(windowRemoveSpy).toHaveBeenCalledWith('pointerup', expect.any(Function));
      expect(windowRemoveSpy).toHaveBeenCalledWith('pointercancel', expect.any(Function));
    });

    it('should not detach if not attached', () => {
      surface.detach();
      const removeEventListenerSpy = jest.spyOn(element, 'removeEventListener');

      surface.detach();

      expect(removeEventListenerSpy).not.toHaveBeenCalled();
    });

    it('should remove listeners from extra elements', () => {
      surface.detach();

      const extraEl = document.createElement('div');
      document.body.appendChild(extraEl);

      surface = new GestureInputSurface(element, listener, { extraElements: [extraEl] });
      surface.attach();

      const extraRemoveSpy = jest.spyOn(extraEl, 'removeEventListener');

      surface.detach();

      expect(extraRemoveSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function));
      expect(extraRemoveSpy).toHaveBeenCalledWith('pointermove', expect.any(Function));

      document.body.removeChild(extraEl);
    });
  });

  describe('dispose', () => {
    beforeEach(() => {
      surface = new GestureInputSurface(element, listener);
      surface.attach();
    });

    it('should call detach', () => {
      const detachSpy = jest.spyOn(surface, 'detach');

      surface.dispose();

      expect(detachSpy).toHaveBeenCalled();
    });

    it('should allow multiple dispose calls', () => {
      surface.dispose();

      expect(() => surface.dispose()).not.toThrow();
    });
  });

  describe('pointer event handling', () => {
    beforeEach(() => {
      surface = new GestureInputSurface(element, listener);
      surface.attach();
    });

    const createPointerEvent = (
      type: string,
      options: Partial<PointerEventInit> = {},
    ): PointerEvent => {
      const event = new PointerEvent(type, {
        pointerId: 1,
        clientX: 200,
        clientY: 250,
        pointerType: 'mouse',
        isPrimary: true,
        bubbles: true,
        cancelable: true,
        ...options,
      });

      Object.defineProperty(event, 'timeStamp', {
        value: Date.now(),
        writable: false,
      });

      return event;
    };

    describe('pointerdown', () => {
      it('should call listener with down phase', () => {
        const event = createPointerEvent('pointerdown');

        element.dispatchEvent(event);

        expect(listener).toHaveBeenCalledWith(
          expect.objectContaining({
            phase: 'down',
            pointerId: 1,
          }),
        );
      });

      it('should calculate local coordinates', () => {
        const event = createPointerEvent('pointerdown', { clientX: 300, clientY: 350 });

        element.dispatchEvent(event);

        expect(listener).toHaveBeenCalledWith(
          expect.objectContaining({
            clientX: 300,
            clientY: 350,
            localX: 200,
            localY: 250,
          }),
        );
      });

      it('should set pointer capture on element', () => {
        const event = createPointerEvent('pointerdown');

        element.dispatchEvent(event);

        expect(element.setPointerCapture).toHaveBeenCalledWith(1);
      });

      it('should handle setPointerCapture errors gracefully', () => {
        (element.setPointerCapture as jest.Mock).mockImplementation(() => {
          throw new Error('Capture failed');
        });

        const event = createPointerEvent('pointerdown');

        expect(() => element.dispatchEvent(event)).not.toThrow();
      });

      it('should include pointer type and isPrimary', () => {
        const event = createPointerEvent('pointerdown', {
          pointerType: 'touch',
          isPrimary: false,
        });

        element.dispatchEvent(event);

        expect(listener).toHaveBeenCalledWith(
          expect.objectContaining({
            pointerType: 'touch',
            isPrimary: false,
          }),
        );
      });

      it('should include timestamp', () => {
        const event = createPointerEvent('pointerdown');

        element.dispatchEvent(event);

        expect(listener).toHaveBeenCalledWith(
          expect.objectContaining({
            timeStamp: expect.any(Number),
          }),
        );
      });

      it('should prevent default when consumeEvents is true', () => {
        const event = createPointerEvent('pointerdown');
        const preventDefaultSpy = jest.spyOn(event, 'preventDefault');

        element.dispatchEvent(event);

        expect(preventDefaultSpy).toHaveBeenCalled();
      });

      it('should not prevent default when consumeEvents is false', () => {
        surface.dispose();
        surface = new GestureInputSurface(element, listener, { consumeEvents: false });
        surface.attach();

        const event = createPointerEvent('pointerdown');
        const preventDefaultSpy = jest.spyOn(event, 'preventDefault');

        element.dispatchEvent(event);

        expect(preventDefaultSpy).not.toHaveBeenCalled();
      });

      it('should handle preventDefault errors gracefully', () => {
        const event = createPointerEvent('pointerdown');
        jest.spyOn(event, 'preventDefault').mockImplementation(() => {
          throw new Error('Cannot prevent default');
        });

        expect(() => element.dispatchEvent(event)).not.toThrow();
      });

      it('should not handle event twice', () => {
        const event = createPointerEvent('pointerdown');
        (event as unknown as { __xrGestureHandled: boolean }).__xrGestureHandled = true;

        element.dispatchEvent(event);

        expect(listener).not.toHaveBeenCalled();
      });

      it('should mark event as handled', () => {
        const event = createPointerEvent('pointerdown');

        element.dispatchEvent(event);

        expect((event as unknown as { __xrGestureHandled: boolean }).__xrGestureHandled).toBe(true);
      });
    });

    describe('pointermove', () => {
      it('should call listener with move phase', () => {
        const event = createPointerEvent('pointermove');

        element.dispatchEvent(event);

        expect(listener).toHaveBeenCalledWith(
          expect.objectContaining({
            phase: 'move',
          }),
        );
      });

      it('should not capture or release pointer', () => {
        const event = createPointerEvent('pointermove');

        element.dispatchEvent(event);

        expect(element.setPointerCapture).not.toHaveBeenCalled();
        expect(element.releasePointerCapture).not.toHaveBeenCalled();
      });

      it('should calculate local coordinates correctly', () => {
        const event = createPointerEvent('pointermove', { clientX: 400, clientY: 500 });

        element.dispatchEvent(event);

        expect(listener).toHaveBeenCalledWith(
          expect.objectContaining({
            localX: 300,
            localY: 400,
          }),
        );
      });
    });

    describe('pointerup', () => {
      it('should call listener with up phase', () => {
        const event = createPointerEvent('pointerup');

        element.dispatchEvent(event);

        expect(listener).toHaveBeenCalledWith(
          expect.objectContaining({
            phase: 'up',
          }),
        );
      });

      it('should release pointer capture', () => {
        const event = createPointerEvent('pointerup');

        element.dispatchEvent(event);

        expect(element.releasePointerCapture).toHaveBeenCalledWith(1);
      });

      it('should handle releasePointerCapture errors gracefully', () => {
        (element.releasePointerCapture as jest.Mock).mockImplementation(() => {
          throw new Error('Release failed');
        });

        const event = createPointerEvent('pointerup');

        expect(() => element.dispatchEvent(event)).not.toThrow();
      });
    });

    describe('pointercancel', () => {
      it('should call listener with cancel phase', () => {
        const event = createPointerEvent('pointercancel');

        element.dispatchEvent(event);

        expect(listener).toHaveBeenCalledWith(
          expect.objectContaining({
            phase: 'cancel',
          }),
        );
      });

      it('should release pointer capture', () => {
        const event = createPointerEvent('pointercancel');

        element.dispatchEvent(event);

        expect(element.releasePointerCapture).toHaveBeenCalledWith(1);
      });
    });

    describe('lostpointercapture', () => {
      it('should call listener with lostcapture phase', () => {
        const event = new PointerEvent('lostpointercapture', {
          pointerId: 1,
          clientX: 200,
          clientY: 250,
          bubbles: true,
          cancelable: true,
        });

        Object.defineProperty(event, 'timeStamp', {
          value: Date.now(),
          writable: false,
        });

        element.dispatchEvent(event);

        expect(listener).toHaveBeenCalledWith(
          expect.objectContaining({
            phase: 'lostcapture',
          }),
        );
      });

      it('should release pointer capture', () => {
        const event = new PointerEvent('lostpointercapture', {
          pointerId: 1,
          clientX: 200,
          clientY: 250,
          bubbles: true,
          cancelable: true,
        });

        Object.defineProperty(event, 'timeStamp', {
          value: Date.now(),
          writable: false,
        });

        element.dispatchEvent(event);

        expect(element.releasePointerCapture).toHaveBeenCalledWith(1);
      });
    });
  });

  describe('coordinate space element', () => {
    it('should use custom coordinate space for local coordinates', () => {
      const coordEl = document.createElement('div');
      document.body.appendChild(coordEl);

      jest.spyOn(coordEl, 'getBoundingClientRect').mockReturnValue({
        left: 50,
        top: 75,
        width: 300,
        height: 300,
        right: 350,
        bottom: 375,
        x: 50,
        y: 75,
        toJSON: jest.fn(),
      });

      surface = new GestureInputSurface(element, listener, { coordinateSpaceEl: coordEl });
      surface.attach();

      const event = new PointerEvent('pointerdown', {
        pointerId: 1,
        clientX: 200,
        clientY: 250,
        bubbles: true,
        cancelable: true,
      });

      Object.defineProperty(event, 'timeStamp', {
        value: Date.now(),
        writable: false,
      });

      element.dispatchEvent(event);

      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          localX: 150,
          localY: 175,
        }),
      );

      document.body.removeChild(coordEl);
    });

    it('should fallback to primary element when coordinateSpaceEl is null', () => {
      surface = new GestureInputSurface(element, listener, { coordinateSpaceEl: null });
      surface.attach();

      const event = new PointerEvent('pointerdown', {
        pointerId: 1,
        clientX: 200,
        clientY: 250,
        bubbles: true,
        cancelable: true,
      });

      Object.defineProperty(event, 'timeStamp', {
        value: Date.now(),
        writable: false,
      });

      element.dispatchEvent(event);

      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          localX: 100,
          localY: 150,
        }),
      );
    });
  });

  describe('surface hardening', () => {
    it('should apply all hardening styles', () => {
      surface = new GestureInputSurface(element, listener, { applyHardening: true });
      surface.attach();

      expect(element.style.touchAction).toBe('none');
      expect((element.style as unknown as { overscrollBehavior: string }).overscrollBehavior).toBe(
        'none',
      );
      expect(element.style.userSelect).toBe('none');
      expect((element.style as unknown as { webkitUserSelect: string }).webkitUserSelect).toBe(
        'none',
      );
      expect((element.style as unknown as { webkitTouchCallout: string }).webkitTouchCallout).toBe(
        'none',
      );
      expect(
        (element.style as unknown as { webkitTapHighlightColor: string }).webkitTapHighlightColor,
      ).toBe('transparent');
    });

    it('should apply hardening to extra elements', () => {
      const extraEl = document.createElement('div');
      document.body.appendChild(extraEl);

      surface = new GestureInputSurface(element, listener, {
        applyHardening: true,
        extraElements: [extraEl],
      });
      surface.attach();

      expect(extraEl.style.touchAction).toBe('none');
      expect(extraEl.style.userSelect).toBe('none');

      document.body.removeChild(extraEl);
    });
  });

  describe('multiple pointers', () => {
    beforeEach(() => {
      surface = new GestureInputSurface(element, listener);
      surface.attach();
    });

    it('should handle multiple pointers independently', () => {
      const event1 = new PointerEvent('pointerdown', {
        pointerId: 1,
        clientX: 200,
        clientY: 250,
        bubbles: true,
        cancelable: true,
        isPrimary: true,
      });

      const event2 = new PointerEvent('pointerdown', {
        pointerId: 2,
        clientX: 300,
        clientY: 350,
        bubbles: true,
        cancelable: true,
        isPrimary: false,
      });

      Object.defineProperty(event1, 'timeStamp', {
        value: Date.now(),
        writable: false,
      });

      Object.defineProperty(event2, 'timeStamp', {
        value: Date.now() + 10,
        writable: false,
      });

      element.dispatchEvent(event1);
      element.dispatchEvent(event2);

      expect(listener).toHaveBeenCalledTimes(2);
      expect(listener).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ pointerId: 1, isPrimary: true }),
      );
      expect(listener).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ pointerId: 2, isPrimary: false }),
      );
    });
  });

  describe('edge cases', () => {
    it('should handle missing pointerType', () => {
      surface = new GestureInputSurface(element, listener);
      surface.attach();

      const event = new PointerEvent('pointerdown', {
        pointerId: 1,
        clientX: 200,
        clientY: 250,
        bubbles: true,
        cancelable: true,
      });

      Object.defineProperty(event, 'pointerType', {
        value: undefined,
        writable: false,
      });

      Object.defineProperty(event, 'timeStamp', {
        value: Date.now(),
        writable: false,
      });

      element.dispatchEvent(event);

      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          pointerType: 'unknown',
        }),
      );
    });

    it('should handle missing isPrimary', () => {
      surface = new GestureInputSurface(element, listener);
      surface.attach();

      const event = new PointerEvent('pointerdown', {
        pointerId: 1,
        clientX: 200,
        clientY: 250,
        bubbles: true,
        cancelable: true,
      });

      Object.defineProperty(event, 'isPrimary', {
        value: undefined,
        writable: false,
      });

      Object.defineProperty(event, 'timeStamp', {
        value: Date.now(),
        writable: false,
      });

      element.dispatchEvent(event);

      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          isPrimary: true,
        }),
      );
    });

    it('should handle non-numeric timestamp', () => {
      surface = new GestureInputSurface(element, listener);
      surface.attach();

      const event = new PointerEvent('pointerdown', {
        pointerId: 1,
        clientX: 200,
        clientY: 250,
        bubbles: true,
        cancelable: true,
      });

      Object.defineProperty(event, 'timeStamp', {
        value: undefined,
        writable: false,
      });

      const beforeTime = Date.now();
      element.dispatchEvent(event);
      const afterTime = Date.now();

      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          timeStamp: expect.any(Number),
        }),
      );

      const receivedTime = listener.mock.calls[0][0].timeStamp;
      expect(receivedTime).toBeGreaterThanOrEqual(beforeTime);
      expect(receivedTime).toBeLessThanOrEqual(afterTime);
    });
  });

  describe('window events', () => {
    it('should handle window pointerup when safety net is enabled', () => {
      surface = new GestureInputSurface(element, listener, { windowSafetyNet: true });
      surface.attach();

      const event = new PointerEvent('pointerup', {
        pointerId: 1,
        clientX: 800,
        clientY: 900,
        bubbles: true,
        cancelable: true,
      });

      Object.defineProperty(event, 'timeStamp', {
        value: Date.now(),
        writable: false,
      });

      window.dispatchEvent(event);

      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          phase: 'up',
          clientX: 800,
          clientY: 900,
        }),
      );
    });

    it('should handle all window events when includeWindow is true', () => {
      surface = new GestureInputSurface(element, listener, { includeWindow: true });
      surface.attach();

      const downEvent = new PointerEvent('pointerdown', {
        pointerId: 1,
        clientX: 100,
        clientY: 100,
        bubbles: true,
        cancelable: true,
      });

      Object.defineProperty(downEvent, 'timeStamp', {
        value: Date.now(),
        writable: false,
      });

      window.dispatchEvent(downEvent);

      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          phase: 'down',
        }),
      );
    });
  });
});
