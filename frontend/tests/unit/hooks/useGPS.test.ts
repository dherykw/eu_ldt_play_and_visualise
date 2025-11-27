// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act } from '@testing-library/react';
import { useGPS } from '../../../src/hooks/useGPS';

function mockPositionError(code: number) {
  return {
    code,
    message: 'Error',
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
  } as unknown as GeolocationPositionError;
}

describe('useGPS', () => {
  type OrientationHandler = (
    event: Partial<{
      alpha: number | null;
      beta: number | null;
      gamma: number | null;
      absolute: boolean | null;
    }>,
  ) => void;

  const mockGeolocation = {
    watchPosition: jest.fn(),
    clearWatch: jest.fn(),
  };

  beforeAll(() => {
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      value: mockGeolocation,
      configurable: true,
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  class MockDeviceOrientationEvent {
    public static readonly dummy = true;

    public static readonly requestPermission?: () => Promise<'granted' | 'denied'>;
  }

  const mockPosition = {
    coords: {
      latitude: 1,
      longitude: 2,
      accuracy: 3,
      altitude: 4,
      altitudeAccuracy: 5,
      heading: 6,
      speed: 7,
    },
  } as GeolocationPosition;

  it('should update orientation on deviceorientation event', () => {
    const mockEvent = {
      alpha: 10,
      beta: 20,
      gamma: 30,
      absolute: true,
    };
    const devEvt = MockDeviceOrientationEvent as unknown as typeof DeviceOrientationEvent;
    globalThis.DeviceOrientationEvent = devEvt;
    const addEventListenerSpy = jest.spyOn(globalThis, 'addEventListener');
    let orientationHandler: OrientationHandler | undefined;

    addEventListenerSpy.mockImplementation((event, handler) => {
      if (event === 'deviceorientation') {
        orientationHandler = handler as typeof orientationHandler;
      }
    });

    const { result } = renderHook(() => useGPS(true));

    act(() => {
      if (orientationHandler) {
        orientationHandler(mockEvent);
      }
    });

    expect(result.current.orientation?.alpha).toBe(10);
    expect(result.current.orientation?.beta).toBe(20);
    expect(result.current.orientation?.gamma).toBe(30);
    expect(result.current.orientation?.absolute).toBe(true);
    expect(result.current.errorOrientation).toBeNull();
    addEventListenerSpy.mockRestore();
  });

  it('should set errorOrientation to UNAVAILABLE if event has no data', () => {
    const mockEvent = {
      alpha: null,
      beta: null,
      gamma: null,
      absolute: null,
    };
    const devEvt = MockDeviceOrientationEvent as unknown as typeof DeviceOrientationEvent;
    globalThis.DeviceOrientationEvent = devEvt;
    const addEventListenerSpy = jest.spyOn(globalThis, 'addEventListener');
    let orientationHandler: OrientationHandler | undefined;

    addEventListenerSpy.mockImplementation((event, handler) => {
      if (event === 'deviceorientation') {
        orientationHandler = handler as typeof orientationHandler;
      }
    });

    const { result } = renderHook(() => useGPS(true));

    act(() => {
      if (orientationHandler) {
        orientationHandler(mockEvent);
      }
    });

    expect(result.current.errorOrientation).toEqual({
      code: 'UNAVAILABLE',
      isPermanent: false,
    });
    addEventListenerSpy.mockRestore();
  });

  it('should update orientation on deviceorientationabsolute event', () => {
    const mockEvent = {
      alpha: 45,
      beta: 55,
      gamma: 65,
      absolute: false,
    };
    const devEvt = MockDeviceOrientationEvent as unknown as typeof DeviceOrientationEvent;
    globalThis.DeviceOrientationEvent = devEvt;
    (
      globalThis as unknown as { ondeviceorientationabsolute: unknown }
    ).ondeviceorientationabsolute = null;
    const addEventListenerSpy = jest.spyOn(globalThis, 'addEventListener');
    let orientationHandler: OrientationHandler | undefined;

    addEventListenerSpy.mockImplementation((event, handler) => {
      if (event === 'deviceorientationabsolute') {
        orientationHandler = handler as typeof orientationHandler;
      }
    });

    const { result } = renderHook(() => useGPS(true));

    act(() => {
      if (orientationHandler) {
        orientationHandler(mockEvent);
      }
    });

    expect(result.current.orientation?.alpha).toBe(45);
    addEventListenerSpy.mockRestore();
    delete (globalThis as unknown as { ondeviceorientationabsolute?: unknown })
      .ondeviceorientationabsolute;
  });

  it('should set errorOrientation if DeviceOrientationEvent not supported', () => {
    const original = globalThis.DeviceOrientationEvent;
    // @ts-expect-error: purposely deleting for test
    delete globalThis.DeviceOrientationEvent;
    const { result } = renderHook(() => useGPS(true));

    expect(result.current.errorOrientation).toEqual({
      code: 'UNSUPPORTED',
      isPermanent: true,
    });
    globalThis.DeviceOrientationEvent = original;
  });

  it('should not set up geolocation if disabled', () => {
    const { result } = renderHook(() => useGPS(false));
    expect(mockGeolocation.watchPosition).not.toHaveBeenCalled();
    expect(result.current.currentGPS).toBeNull();
    expect(result.current.errorGPS).toBeNull();
  });

  it('should set error if geolocation is not supported', () => {
    const original = globalThis.navigator.geolocation;
    // @ts-expect-error: deleting geolocation to simulate unsupported environment
    delete globalThis.navigator.geolocation;
    const { result } = renderHook(() => useGPS(true));

    expect(result.current.errorGPS).toEqual({
      code: 'UNSUPPORTED',
      isPermanent: true,
    });
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      value: original,
      configurable: true,
    });
  });

  it('should update currentGPS on success', () => {
    let successCb: (position: GeolocationPosition) => void = () => {};
    mockGeolocation.watchPosition.mockImplementation(
      (success: (position: GeolocationPosition) => void) => {
        successCb = success;
        return 1;
      },
    );
    const { result } = renderHook(() => useGPS(true));

    act(() => {
      successCb(mockPosition);
    });

    expect(result.current.currentGPS).toEqual(mockPosition.coords);
    expect(result.current.errorGPS).toBeNull();
  });

  it('should set PERMISSION_DENIED error and clear GPS', () => {
    let errorCb: (err: GeolocationPositionError) => void = () => {};
    mockGeolocation.watchPosition.mockImplementation(
      (_: unknown, error: (err: GeolocationPositionError) => void) => {
        errorCb = error;
        return 1;
      },
    );
    const { result } = renderHook(() => useGPS(true));
    const error = mockPositionError(1);

    act(() => {
      errorCb(error);
    });

    expect(result.current.errorGPS).toEqual({
      code: 'PERMISSION_DENIED',
      isPermanent: true,
    });
    expect(result.current.currentGPS).toBeNull();
  });

  it('should set SIGNAL_LOST error and preserve GPS data on POSITION_UNAVAILABLE', () => {
    let successCb: (position: GeolocationPosition) => void = () => {};
    let errorCb: (err: GeolocationPositionError) => void = () => {};

    mockGeolocation.watchPosition.mockImplementation(
      (success: typeof successCb, error: typeof errorCb) => {
        successCb = success;
        errorCb = error;
        return 1;
      },
    );

    const { result } = renderHook(() => useGPS(true));

    act(() => {
      successCb(mockPosition);
    });

    const error = mockPositionError(2);
    act(() => {
      errorCb(error);
    });

    expect(result.current.errorGPS).toEqual({
      code: 'SIGNAL_LOST',
      isPermanent: false,
    });
    expect(result.current.currentGPS).toEqual(mockPosition.coords);
  });

  it('should set SIGNAL_LOST error on TIMEOUT', () => {
    let errorCb: (err: GeolocationPositionError) => void = () => {};
    mockGeolocation.watchPosition.mockImplementation(
      (_: unknown, error: (err: GeolocationPositionError) => void) => {
        errorCb = error;
        return 1;
      },
    );
    const { result } = renderHook(() => useGPS(true));
    const error = mockPositionError(3);

    act(() => {
      errorCb(error);
    });

    expect(result.current.errorGPS).toEqual({
      code: 'SIGNAL_LOST',
      isPermanent: false,
    });
  });

  it('should clear watch on unmount', () => {
    mockGeolocation.watchPosition.mockReturnValue(42);
    const { unmount } = renderHook(() => useGPS(true));
    unmount();
    expect(mockGeolocation.clearWatch).toHaveBeenCalledWith(42);
  });

  describe('reqPermission', () => {
    const original = globalThis.DeviceOrientationEvent;
    afterEach(() => {
      globalThis.DeviceOrientationEvent = original;
    });

    it('should resolve true if requestPermission granted', async () => {
      const reqPerm = jest.fn().mockResolvedValue('granted');
      const mockClass = MockDeviceOrientationEvent as unknown as {
        requestPermission: typeof reqPerm;
      };
      mockClass.requestPermission = reqPerm;
      const devEvt = MockDeviceOrientationEvent as unknown as typeof DeviceOrientationEvent;
      globalThis.DeviceOrientationEvent = devEvt;
      const { result } = renderHook(() => useGPS(true));

      await act(async () => {
        const granted = await result.current.reqPermission();
        expect(granted).toBe(true);
        expect(result.current.errorOrientation).toBeNull();
      });
    });

    it('should set errorOrientation if requestPermission denied', async () => {
      const reqPerm = jest.fn().mockResolvedValue('denied');
      const mockClass = MockDeviceOrientationEvent as unknown as {
        requestPermission: typeof reqPerm;
      };
      mockClass.requestPermission = reqPerm;
      const devEvt = MockDeviceOrientationEvent as unknown as typeof DeviceOrientationEvent;
      globalThis.DeviceOrientationEvent = devEvt;
      const { result } = renderHook(() => useGPS(true));

      await act(async () => {
        const granted = await result.current.reqPermission();
        expect(granted).toBe(false);
      });

      expect(result.current.errorOrientation).toEqual({
        code: 'PERMISSION_DENIED',
        isPermanent: true,
      });
    });

    it('should set errorOrientation if requestPermission throws', async () => {
      const reqPerm = jest.fn().mockRejectedValue(new Error('fail'));
      const mockClass = MockDeviceOrientationEvent as unknown as {
        requestPermission: typeof reqPerm;
      };
      mockClass.requestPermission = reqPerm;
      const devEvt = MockDeviceOrientationEvent as unknown as typeof DeviceOrientationEvent;
      globalThis.DeviceOrientationEvent = devEvt;
      const { result } = renderHook(() => useGPS(true));

      await act(async () => {
        const granted = await result.current.reqPermission();
        expect(granted).toBe(false);
      });

      expect(result.current.errorOrientation).toEqual({
        code: 'UNKNOWN',
        isPermanent: true,
      });
    });

    it('should return true if requestPermission is not a function', async () => {
      const originalDeviceOrientationEvent = globalThis.DeviceOrientationEvent;
      globalThis.DeviceOrientationEvent = {} as typeof DeviceOrientationEvent;
      const { result } = renderHook(() => useGPS(true));
      let granted;
      await act(async () => {
        granted = await result.current.reqPermission();
      });
      expect(granted).toBe(true);
      globalThis.DeviceOrientationEvent = originalDeviceOrientationEvent;
    });
  });

  it('should update bearing when currentGPS and orientation are set', () => {
    let successCb: (position: { coords: typeof gps }) => void;
    const mockEvent = { alpha: 90, beta: 0, gamma: 0, absolute: true };
    const gps = {
      latitude: 10,
      longitude: 20,
      accuracy: 5,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    };
    mockGeolocation.watchPosition.mockImplementation((success) => {
      successCb = success;
      return 1;
    });
    const devEvt = MockDeviceOrientationEvent as unknown as typeof DeviceOrientationEvent;
    globalThis.DeviceOrientationEvent = devEvt;
    const addEventListenerSpy = jest.spyOn(globalThis, 'addEventListener');
    let orientationHandler: EventListener;
    addEventListenerSpy.mockImplementation((event, handler) => {
      if (event === 'deviceorientation') {
        orientationHandler = handler as EventListener;
      }
    });
    const { result } = renderHook(() => useGPS(true));
    act(() => {
      successCb({ coords: gps });
      orientationHandler!(mockEvent as unknown as Event);
    });
    expect(result.current.bearing).toBe(90);
    addEventListenerSpy.mockRestore();
  });
});
