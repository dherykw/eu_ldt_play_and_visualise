// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */

import TapPanPinchRecognizer, {
  TapPanPinchCallbacks,
  TapPanPinchConfig,
} from '../../../../../../src/xr/core/interaction/gestures/GestureRecognizer';
import { GesturePointerEvent } from '../../../../../../src/xr/core/interaction/gestures/GestureInputSurface';

/* eslint-disable @typescript-eslint/no-explicit-any */

describe('TapPanPinchRecognizer', () => {
  let callbacks: TapPanPinchCallbacks;
  let recognizer: TapPanPinchRecognizer;

  const createGestureEvent = (
    phase: GesturePointerEvent['phase'],
    options: {
      pointerId?: number;
      localX?: number;
      localY?: number;
      timeStamp?: number;
      clientX?: number;
      clientY?: number;
      pointerType?: string;
      isPrimary?: boolean;
    } = {},
  ): GesturePointerEvent => {
    return {
      phase,
      pointerId: options.pointerId ?? 1,
      localX: options.localX ?? 100,
      localY: options.localY ?? 100,
      clientX: options.clientX ?? 100,
      clientY: options.clientY ?? 100,
      timeStamp: options.timeStamp ?? Date.now(),
      pointerType: options.pointerType ?? 'mouse',
      isPrimary: options.isPrimary ?? true,
    };
  };

  beforeEach(() => {
    jest.useFakeTimers();
    callbacks = {
      onTap: jest.fn(),
      onPanStart: jest.fn(),
      onPanMove: jest.fn(),
      onPanEnd: jest.fn(),
      onPinchStart: jest.fn(),
      onPinchDelta: jest.fn(),
      onPinchEnd: jest.fn(),
      onCancel: jest.fn(),
    };
  });

  afterEach(() => {
    if (recognizer) {
      recognizer.reset();
    }
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  describe('constructor', () => {
    it('should initialize with default config', () => {
      recognizer = new TapPanPinchRecognizer(callbacks);

      expect(recognizer).toBeDefined();
    });

    it('should initialize with custom config', () => {
      const config: TapPanPinchConfig = {
        tapMaxMs: 500,
        tapMaxMovePx: 20,
        panStartThresholdPx: 10,
        panMinMovePx: 2,
        pinchMinDeltaPx: 1.0,
      };

      recognizer = new TapPanPinchRecognizer(callbacks, config);

      expect(recognizer).toBeDefined();
    });

    it('should initialize with partial config', () => {
      const config: TapPanPinchConfig = {
        tapMaxMs: 400,
      };

      recognizer = new TapPanPinchRecognizer(callbacks, config);

      expect(recognizer).toBeDefined();
    });
  });

  describe('reset', () => {
    beforeEach(() => {
      recognizer = new TapPanPinchRecognizer(callbacks);
    });

    it('should clear all internal state', () => {
      recognizer.handle(createGestureEvent('down'));
      recognizer.reset();
      recognizer.handle(createGestureEvent('move', { localX: 200, localY: 200 }));

      expect(callbacks.onPanMove).not.toHaveBeenCalled();
    });

    it('should allow starting new gestures after reset', () => {
      recognizer.handle(createGestureEvent('down'));
      recognizer.reset();

      recognizer.handle(createGestureEvent('down'));
      recognizer.handle(createGestureEvent('up'));

      expect(callbacks.onTap).toHaveBeenCalled();
    });
  });

  describe('tap gesture', () => {
    beforeEach(() => {
      recognizer = new TapPanPinchRecognizer(callbacks);
    });

    it('should recognize a simple tap', () => {
      const timeStamp = Date.now();

      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 150, timeStamp }));
      recognizer.handle(
        createGestureEvent('up', { localX: 100, localY: 150, timeStamp: timeStamp + 50 }),
      );

      expect(callbacks.onTap).toHaveBeenCalledWith(100, 150);
      expect(callbacks.onTap).toHaveBeenCalledTimes(1);
    });

    it('should call onPanEnd after tap', () => {
      const timeStamp = Date.now();

      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 150, timeStamp }));
      recognizer.handle(
        createGestureEvent('up', { localX: 100, localY: 150, timeStamp: timeStamp + 50 }),
      );

      expect(callbacks.onPanEnd).toHaveBeenCalledTimes(1);
    });

    it('should recognize tap with small movement within threshold', () => {
      const timeStamp = Date.now();

      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100, timeStamp }));
      recognizer.handle(
        createGestureEvent('move', { localX: 105, localY: 105, timeStamp: timeStamp + 50 }),
      );
      recognizer.handle(
        createGestureEvent('up', { localX: 106, localY: 106, timeStamp: timeStamp + 100 }),
      );

      expect(callbacks.onTap).toHaveBeenCalledWith(100, 100);
    });

    it('should not recognize tap if movement exceeds threshold', () => {
      const timeStamp = Date.now();

      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100, timeStamp }));
      recognizer.handle(
        createGestureEvent('move', { localX: 120, localY: 120, timeStamp: timeStamp + 50 }),
      );
      recognizer.handle(
        createGestureEvent('up', { localX: 120, localY: 120, timeStamp: timeStamp + 100 }),
      );

      expect(callbacks.onTap).not.toHaveBeenCalled();
    });

    it('should not recognize tap if duration exceeds limit', () => {
      const timeStamp = Date.now();

      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100, timeStamp }));
      recognizer.handle(
        createGestureEvent('up', { localX: 100, localY: 100, timeStamp: timeStamp + 350 }),
      );

      expect(callbacks.onTap).not.toHaveBeenCalled();
    });

    it('should respect custom tapMaxMs config', () => {
      recognizer = new TapPanPinchRecognizer(callbacks, { tapMaxMs: 500 });
      const timeStamp = Date.now();

      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100, timeStamp }));
      recognizer.handle(
        createGestureEvent('up', { localX: 100, localY: 100, timeStamp: timeStamp + 450 }),
      );

      expect(callbacks.onTap).toHaveBeenCalledWith(100, 100);
    });

    it('should respect custom tapMaxMovePx config', () => {
      recognizer = new TapPanPinchRecognizer(callbacks, { tapMaxMovePx: 20 });
      const timeStamp = Date.now();

      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100, timeStamp }));
      recognizer.handle(
        createGestureEvent('move', { localX: 110, localY: 110, timeStamp: timeStamp + 50 }),
      );
      recognizer.handle(
        createGestureEvent('up', { localX: 110, localY: 110, timeStamp: timeStamp + 100 }),
      );

      expect(callbacks.onTap).toHaveBeenCalledWith(100, 100);
    });

    it('should not recognize tap after cancel', () => {
      const timeStamp = Date.now();

      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100, timeStamp }));
      recognizer.handle(createGestureEvent('cancel'));

      expect(callbacks.onTap).not.toHaveBeenCalled();
      expect(callbacks.onCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe('pan gesture', () => {
    beforeEach(() => {
      recognizer = new TapPanPinchRecognizer(callbacks);
    });

    it('should recognize pan without threshold', () => {
      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { localX: 110, localY: 105 }));

      expect(callbacks.onPanMove).toHaveBeenCalledWith(10, 5, 110, 105);
    });

    it('should recognize pan with threshold', () => {
      recognizer = new TapPanPinchRecognizer(callbacks, {
        panStartThresholdPx: 15,
        tapMaxMovePx: 50, // High enough to not interfere with test
      });

      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { localX: 110, localY: 110 }));

      expect(callbacks.onPanStart).not.toHaveBeenCalled();

      recognizer.handle(createGestureEvent('move', { localX: 120, localY: 120 }));

      expect(callbacks.onPanStart).toHaveBeenCalledWith(120, 120);
      expect(callbacks.onPanMove).toHaveBeenCalledWith(10, 10, 120, 120);
    });

    it('should track pan deltas correctly', () => {
      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { localX: 110, localY: 105 }));
      recognizer.handle(createGestureEvent('move', { localX: 115, localY: 110 }));

      expect(callbacks.onPanMove).toHaveBeenCalledTimes(2);
      expect(callbacks.onPanMove).toHaveBeenNthCalledWith(1, 10, 5, 110, 105);
      expect(callbacks.onPanMove).toHaveBeenNthCalledWith(2, 5, 5, 115, 110);
    });

    it('should call onPanEnd when pointer is released', () => {
      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { localX: 150, localY: 150 }));
      recognizer.handle(createGestureEvent('up'));

      expect(callbacks.onPanEnd).toHaveBeenCalledTimes(1);
    });

    it('should respect panMinMovePx threshold', () => {
      recognizer = new TapPanPinchRecognizer(callbacks, { panMinMovePx: 5 });

      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { localX: 103, localY: 102 }));

      expect(callbacks.onPanMove).not.toHaveBeenCalled();

      recognizer.handle(createGestureEvent('move', { localX: 110, localY: 108 }));

      expect(callbacks.onPanMove).toHaveBeenCalledWith(7, 6, 110, 108);
    });

    it('should only track dominant pointer', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 200 }));
      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 250, localY: 250 }));

      expect(callbacks.onPanMove).not.toHaveBeenCalled();
    });

    it('should handle negative deltas', () => {
      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { localX: 90, localY: 85 }));

      expect(callbacks.onPanMove).toHaveBeenCalledWith(-10, -15, 90, 85);
    });

    it('should cancel tap after panning beyond threshold', () => {
      const timeStamp = Date.now();

      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100, timeStamp }));
      recognizer.handle(
        createGestureEvent('move', { localX: 120, localY: 120, timeStamp: timeStamp + 50 }),
      );
      recognizer.handle(
        createGestureEvent('up', { localX: 120, localY: 120, timeStamp: timeStamp + 100 }),
      );

      expect(callbacks.onTap).not.toHaveBeenCalled();
    });
  });

  describe('pinch gesture', () => {
    beforeEach(() => {
      recognizer = new TapPanPinchRecognizer(callbacks);
    });

    it('should recognize pinch start with two pointers', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));

      expect(callbacks.onPinchStart).toHaveBeenCalledTimes(1);
    });

    it('should track pinch delta on movement', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 250, localY: 100 }));

      expect(callbacks.onPinchDelta).toHaveBeenCalledWith(expect.any(Number));
      const delta = (callbacks.onPinchDelta as jest.Mock).mock.calls[0][0];
      expect(delta).toBeCloseTo(50, 0);
    });

    it('should track pinch-in (zoom out)', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 150, localY: 100 }));

      const delta = (callbacks.onPinchDelta as jest.Mock).mock.calls[0][0];
      expect(delta).toBeCloseTo(-50, 0);
    });

    it('should call onPinchEnd when one finger is released', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));
      recognizer.handle(createGestureEvent('up', { pointerId: 2 }));

      expect(callbacks.onPinchEnd).toHaveBeenCalledTimes(1);
    });

    it('should call onPanEnd after pinch ends', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));
      recognizer.handle(createGestureEvent('up', { pointerId: 1 }));
      recognizer.handle(createGestureEvent('up', { pointerId: 2 }));

      expect(callbacks.onPanEnd).toHaveBeenCalledTimes(1);
    });

    it('should respect pinchMinDeltaPx threshold', () => {
      recognizer = new TapPanPinchRecognizer(callbacks, { pinchMinDeltaPx: 10 });

      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));

      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 205, localY: 100 }));
      expect(callbacks.onPinchDelta).not.toHaveBeenCalled();

      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 220, localY: 100 }));

      expect(callbacks.onPinchDelta).toHaveBeenCalled();
    });

    it('should cancel tap when pinch starts', () => {
      const timeStamp = Date.now();

      recognizer.handle(
        createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100, timeStamp }),
      );
      recognizer.handle(
        createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100, timeStamp }),
      );
      recognizer.handle(createGestureEvent('up', { pointerId: 1, timeStamp: timeStamp + 50 }));
      recognizer.handle(createGestureEvent('up', { pointerId: 2, timeStamp: timeStamp + 100 }));

      expect(callbacks.onTap).not.toHaveBeenCalled();
    });

    it('should cancel pan when pinch starts', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { pointerId: 1, localX: 150, localY: 150 }));

      (callbacks.onPanMove as jest.Mock).mockClear();

      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));

      expect(callbacks.onPinchStart).toHaveBeenCalled();

      recognizer.handle(createGestureEvent('move', { pointerId: 1, localX: 160, localY: 160 }));

      expect(callbacks.onPanMove).not.toHaveBeenCalled();
    });

    it('should handle diagonal pinch correctly', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 200 }));
      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 250, localY: 250 }));

      expect(callbacks.onPinchDelta).toHaveBeenCalled();
      const delta = (callbacks.onPinchDelta as jest.Mock).mock.calls[0][0];
      expect(delta).toBeCloseTo(70.71, 1);
    });

    it('should track multiple pinch movements', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));

      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 220, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 250, localY: 100 }));

      expect(callbacks.onPinchDelta).toHaveBeenCalledTimes(2);
    });

    it('should handle both pointers moving', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));

      recognizer.handle(createGestureEvent('move', { pointerId: 1, localX: 90, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 210, localY: 100 }));

      expect(callbacks.onPinchDelta).toHaveBeenCalled();
    });
  });

  describe('cancel and lostcapture', () => {
    beforeEach(() => {
      recognizer = new TapPanPinchRecognizer(callbacks);
    });

    it('should call onCancel on cancel event', () => {
      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('cancel'));

      expect(callbacks.onCancel).toHaveBeenCalledTimes(1);
    });

    it('should call onCancel on lostcapture event', () => {
      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('lostcapture'));

      expect(callbacks.onCancel).toHaveBeenCalledTimes(1);
    });

    it('should end pinch on cancel', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));
      recognizer.handle(createGestureEvent('cancel', { pointerId: 1 }));

      expect(callbacks.onPinchEnd).toHaveBeenCalledTimes(1);
      expect(callbacks.onCancel).toHaveBeenCalledTimes(1);
    });

    it('should clear state on cancel', () => {
      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { localX: 150, localY: 150 }));
      recognizer.handle(createGestureEvent('cancel'));

      (callbacks.onPanMove as jest.Mock).mockClear();
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 110, localY: 110 }));

      expect(callbacks.onPanMove).toHaveBeenCalled();
    });

    it('should handle cancel with no active gesture', () => {
      expect(() => recognizer.handle(createGestureEvent('cancel'))).not.toThrow();
      expect(callbacks.onCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe('edge cases', () => {
    beforeEach(() => {
      recognizer = new TapPanPinchRecognizer(callbacks);
    });

    it('should ignore move events for unknown pointers', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { pointerId: 999, localX: 150, localY: 150 }));

      expect(callbacks.onPanMove).not.toHaveBeenCalled();
    });

    it('should ignore up events for unknown pointers', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));

      expect(() => recognizer.handle(createGestureEvent('up', { pointerId: 999 }))).not.toThrow();

      expect(callbacks.onPanEnd).not.toHaveBeenCalled();
    });

    it('should handle zero movement', () => {
      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { localX: 100, localY: 100 }));

      expect(callbacks.onPanMove).toHaveBeenCalledWith(0, 0, 100, 100);
    });

    it('should handle very small pinch delta', () => {
      recognizer = new TapPanPinchRecognizer(callbacks, { pinchMinDeltaPx: 0.1 });

      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 200.5, localY: 100 }));

      expect(callbacks.onPinchDelta).toHaveBeenCalled();
    });

    it('should handle pointer released when not dominant', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));

      (callbacks.onPanEnd as jest.Mock).mockClear();
      recognizer.handle(createGestureEvent('up', { pointerId: 2 }));

      expect(callbacks.onPanEnd).not.toHaveBeenCalled();

      recognizer.handle(createGestureEvent('up', { pointerId: 1 }));

      expect(callbacks.onPanEnd).toHaveBeenCalledTimes(1);
    });

    it('should handle undefined timeStamp', () => {
      recognizer.handle(
        createGestureEvent('down', { localX: 100, localY: 100, timeStamp: undefined }),
      );
      recognizer.handle(
        createGestureEvent('up', { localX: 100, localY: 100, timeStamp: undefined }),
      );

      expect(callbacks.onTap).toHaveBeenCalled();
    });

    it('should calculate elapsed time correctly with fallback', () => {
      recognizer.handle(
        createGestureEvent('down', { localX: 100, localY: 100, timeStamp: undefined }),
      );

      jest.advanceTimersByTime(100);

      recognizer.handle(
        createGestureEvent('up', { localX: 100, localY: 100, timeStamp: undefined }),
      );

      expect(callbacks.onTap).toHaveBeenCalled();
    });

    it('should handle three or more pointers', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 3, localX: 150, localY: 200 }));

      expect(callbacks.onPinchStart).toHaveBeenCalledTimes(1);

      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 250, localY: 100 }));

      expect(callbacks.onPinchDelta).toHaveBeenCalled();
    });

    it('should handle zero-distance pinch points', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 100, localY: 100 }));

      expect(callbacks.onPinchStart).toHaveBeenCalledTimes(1);

      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 110, localY: 110 }));

      expect(callbacks.onPinchDelta).toHaveBeenCalled();
    });

    it('should handle rapid down-up sequences', () => {
      const timeStamp = Date.now();

      for (let i = 0; i < 5; i++) {
        recognizer.handle(
          createGestureEvent('down', { localX: 100, localY: 100, timeStamp: timeStamp + i * 100 }),
        );
        recognizer.handle(
          createGestureEvent('up', {
            localX: 100,
            localY: 100,
            timeStamp: timeStamp + i * 100 + 50,
          }),
        );
      }

      expect(callbacks.onTap).toHaveBeenCalledTimes(5);
    });
  });

  describe('config edge cases', () => {
    it('should handle zero thresholds', () => {
      recognizer = new TapPanPinchRecognizer(callbacks, {
        tapMaxMs: 0,
        tapMaxMovePx: 0,
        panStartThresholdPx: 0,
        panMinMovePx: 0,
        pinchMinDeltaPx: 0,
      });

      const timeStamp = Date.now();

      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100, timeStamp }));
      recognizer.handle(
        createGestureEvent('up', { localX: 100, localY: 100, timeStamp: timeStamp + 1 }),
      );

      // Tap should not be recognized (exceeds 0ms limit)
      expect(callbacks.onTap).not.toHaveBeenCalled();
    });

    it('should handle very large thresholds', () => {
      recognizer = new TapPanPinchRecognizer(callbacks, {
        tapMaxMs: 10000,
        tapMaxMovePx: 1000,
        panStartThresholdPx: 500,
      });

      const timeStamp = Date.now();

      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100, timeStamp }));
      recognizer.handle(
        createGestureEvent('move', { localX: 300, localY: 300, timeStamp: timeStamp + 100 }),
      );

      expect(callbacks.onPanStart).not.toHaveBeenCalled();

      recognizer.handle(
        createGestureEvent('up', { localX: 300, localY: 300, timeStamp: timeStamp + 200 }),
      );

      expect(callbacks.onTap).toHaveBeenCalled();
    });

    it('should handle negative config values gracefully', () => {
      recognizer = new TapPanPinchRecognizer(callbacks, {
        tapMaxMs: -100,
        tapMaxMovePx: -10,
        panStartThresholdPx: -5,
        panMinMovePx: -2,
        pinchMinDeltaPx: -1,
      });

      const timeStamp = Date.now();

      recognizer.handle(createGestureEvent('down', { localX: 100, localY: 100, timeStamp }));
      recognizer.handle(
        createGestureEvent('up', { localX: 100, localY: 100, timeStamp: timeStamp + 50 }),
      );

      expect(callbacks.onTap).not.toHaveBeenCalled();
    });
  });

  describe('complex gesture sequences', () => {
    beforeEach(() => {
      recognizer = new TapPanPinchRecognizer(callbacks);
    });

    it('should handle pan -> pinch -> pan sequence', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { pointerId: 1, localX: 150, localY: 150 }));

      expect(callbacks.onPanMove).toHaveBeenCalled();
      (callbacks.onPanMove as jest.Mock).mockClear();

      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));
      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 250, localY: 100 }));

      expect(callbacks.onPinchStart).toHaveBeenCalled();
      expect(callbacks.onPinchDelta).toHaveBeenCalled();
      expect(callbacks.onPanMove).not.toHaveBeenCalled();

      recognizer.handle(createGestureEvent('up', { pointerId: 2 }));

      expect(callbacks.onPinchEnd).toHaveBeenCalled();

      // Continue pan with first pointer
      recognizer.handle(createGestureEvent('move', { pointerId: 1, localX: 160, localY: 160 }));

      expect(callbacks.onPanMove).toHaveBeenCalled();
    });

    it('should handle multiple taps in sequence', () => {
      const timeStamp = Date.now();

      // First tap
      recognizer.handle(
        createGestureEvent('down', { localX: 100, localY: 100, timeStamp: timeStamp }),
      );
      recognizer.handle(
        createGestureEvent('up', { localX: 100, localY: 100, timeStamp: timeStamp + 50 }),
      );

      // Second tap
      recognizer.handle(
        createGestureEvent('down', { localX: 200, localY: 200, timeStamp: timeStamp + 200 }),
      );
      recognizer.handle(
        createGestureEvent('up', { localX: 200, localY: 200, timeStamp: timeStamp + 250 }),
      );

      expect(callbacks.onTap).toHaveBeenCalledTimes(2);
      expect(callbacks.onTap).toHaveBeenNthCalledWith(1, 100, 100);
      expect(callbacks.onTap).toHaveBeenNthCalledWith(2, 200, 200);
    });

    it('should handle continuous pinch movements', () => {
      recognizer.handle(createGestureEvent('down', { pointerId: 1, localX: 100, localY: 100 }));
      recognizer.handle(createGestureEvent('down', { pointerId: 2, localX: 200, localY: 100 }));

      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 250, localY: 100 }));
      const delta1 = (callbacks.onPinchDelta as jest.Mock).mock.calls[0][0];
      expect(delta1).toBeGreaterThan(0);

      recognizer.handle(createGestureEvent('move', { pointerId: 2, localX: 150, localY: 100 }));
      const delta2 = (callbacks.onPinchDelta as jest.Mock).mock.calls[1][0];
      expect(delta2).toBeLessThan(0);

      expect(callbacks.onPinchDelta).toHaveBeenCalledTimes(2);
    });
  });
});
