// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { calculateBearing, SensorData } from '../../../src/utils/mapTracking.utils';

describe('calculateBearing', () => {
  const baseSensorData: SensorData = {
    currentGPS: {
      latitude: 52.520007,
      longitude: 13.404954,
      accuracy: 150,
      altitude: null,
      altitudeAccuracy: null,
      heading: 90,
      speed: 2,
    },
    orientation: {
      alpha: 180,
      beta: 90,
      gamma: 0,
      absolute: true,
    },
    errorGPS: null,
    errorOrientation: null,
  };

  const mockWindow = {
    screen: {
      orientation: {
        angle: 0,
      },
    },
  } as Window;

  test('should prioritize GPS bearing when speed is above threshold', () => {
    const result = calculateBearing(baseSensorData, mockWindow, 1);
    expect(result).toBe(90);
  });

  test('should use compass bearing when GPS heading is null', () => {
    const sensorData: SensorData = {
      ...baseSensorData,
      currentGPS: { ...baseSensorData.currentGPS, heading: null, speed: 0 },
    };
    const result = calculateBearing(sensorData, mockWindow, 1);
    expect(result).toBe(180);
  });

  test('should use compass bearing when GPS speed is below threshold', () => {
    const sensorData: SensorData = {
      ...baseSensorData,
      currentGPS: { ...baseSensorData.currentGPS, speed: 0.5 },
    };
    const result = calculateBearing(sensorData, mockWindow, 1);
    expect(result).toBe(180);
  });

  test('should apply screen rotation to compass bearing', () => {
    const sensorData: SensorData = {
      ...baseSensorData,
      currentGPS: { ...baseSensorData.currentGPS, heading: null, speed: 0 },
    };
    const landscapeWindow = {
      screen: {
        orientation: {
          angle: 90,
        },
      },
    } as Window;
    const result = calculateBearing(sensorData, landscapeWindow, 1);
    expect(result).toBe(90);
  });

  test('should ignore compass bearing when orientation is not absolute', () => {
    const sensorData: SensorData = {
      ...baseSensorData,
      currentGPS: { ...baseSensorData.currentGPS, heading: null, speed: 0 },
      orientation: {
        alpha: 180,
        beta: 90,
        gamma: 0,
        absolute: false,
      },
    };
    const result = calculateBearing(sensorData, mockWindow, 1);
    expect(result).toBe(0);
  });

  test('should return 0 when orientation is null', () => {
    const sensorData: SensorData = {
      ...baseSensorData,
      currentGPS: { ...baseSensorData.currentGPS, heading: null, speed: 0 },
      orientation: null,
    };
    const result = calculateBearing(sensorData, mockWindow, 1);
    expect(result).toBe(0);
  });

  test('should return 0 when orientation alpha is null', () => {
    const sensorData: SensorData = {
      ...baseSensorData,
      currentGPS: { ...baseSensorData.currentGPS, heading: null, speed: 0 },
      orientation: {
        alpha: null,
        beta: 90,
        gamma: 0,
        absolute: true,
      },
    };
    const result = calculateBearing(sensorData, mockWindow, 1);
    expect(result).toBe(0);
  });

  test('should return 0 when both GPS and compass are unavailable', () => {
    const sensorData: SensorData = {
      ...baseSensorData,
      currentGPS: { ...baseSensorData.currentGPS, heading: null, speed: 0 },
      orientation: {
        alpha: 180,
        beta: 90,
        gamma: 0,
        absolute: false,
      },
    };
    const result = calculateBearing(sensorData, mockWindow, 1);
    expect(result).toBe(0);
  });

  test('should normalize GPS bearing values', () => {
    const sensorData: SensorData = {
      ...baseSensorData,
      currentGPS: { ...baseSensorData.currentGPS, heading: 450, speed: 2 },
    };
    const result = calculateBearing(sensorData, mockWindow, 1);
    expect(result).toBe(90);
  });

  test('should normalize compass bearing values', () => {
    const sensorData: SensorData = {
      ...baseSensorData,
      currentGPS: { ...baseSensorData.currentGPS, heading: null, speed: 0 },
      orientation: {
        alpha: 540,
        beta: 90,
        gamma: 0,
        absolute: true,
      },
    };
    const result = calculateBearing(sensorData, mockWindow, 1);
    expect(result).toBe(180);
  });

  test('should use default minSpeedThreshold when not provided', () => {
    const result = calculateBearing(baseSensorData, mockWindow);
    expect(result).toBe(90);
  });

  test('should normalize negative compass bearing with screen rotation', () => {
    const sensorData: SensorData = {
      ...baseSensorData,
      currentGPS: { ...baseSensorData.currentGPS, heading: null, speed: 0 },
      orientation: {
        alpha: 45,
        beta: 90,
        gamma: 0,
        absolute: true,
      },
    };
    const landscapeWindow = {
      screen: {
        orientation: {
          angle: 90,
        },
      },
    } as Window;
    const result = calculateBearing(sensorData, landscapeWindow, 1);
    expect(result).toBe(315);
  });

  test('should handle missing screen orientation by returning 0', () => {
    const sensorData: SensorData = {
      ...baseSensorData,
      currentGPS: { ...baseSensorData.currentGPS, heading: null, speed: 0 },
    };
    const windowWithoutOrientation = {} as Window;
    const result = calculateBearing(sensorData, windowWithoutOrientation, 1);
    expect(result).toBe(180);
  });
});
