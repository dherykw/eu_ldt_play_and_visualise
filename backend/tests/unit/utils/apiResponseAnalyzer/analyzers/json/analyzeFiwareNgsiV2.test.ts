// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import {
  SPECIFIC_TYPES,
  SUPER_TYPES,
} from '../../../../../../src/utils/apiResponseAnalyzer/types';
import { analyzeFiwareNgsiV2 } from '../../../../../../src/utils/apiResponseAnalyzer/analyzers/json/analyzeFiwareNgsiV2';

describe('analyzeFiwareNgsiV2', () => {
  it('should return success for a valid single NGSI-V2 entity payload', () => {
    const payload = {
      id: 'Room1',
      type: 'Room',
      temperature: {
        value: 23,
        type: 'Number',
        metadata: {},
      },
      pressure: {
        value: 720,
        type: 'Number',
        metadata: {},
      },
    };
    const result = analyzeFiwareNgsiV2(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.FIWARE_NGSI_V2);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return success for a valid array of NGSI-V2 entities payload', () => {
    const payload = [
      {
        id: 'Room1',
        type: 'Room',
        temperature: {
          value: 23,
          type: 'Number',
          metadata: {},
        },
      },
      {
        id: 'Room2',
        type: 'Room',
        temperature: {
          value: 25,
          type: 'Number',
          metadata: {},
        },
      },
    ];
    const result = analyzeFiwareNgsiV2(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.FIWARE_NGSI_V2);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return success for a valid single NGSI-V2 entity payload with keyValues format', () => {
    const payload = {
      id: 'Room1',
      type: 'Room',
      temperature: 23,
      pressure: 720,
    };
    const result = analyzeFiwareNgsiV2(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.FIWARE_NGSI_V2);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return failure if id is missing', () => {
    const payload = {
      type: 'Room',
      temperature: {
        value: 23,
        type: 'Number',
      },
    };
    const result = analyzeFiwareNgsiV2(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure if type is missing', () => {
    const payload = {
      id: 'Room1',
      temperature: {
        value: 23,
        type: 'Number',
      },
    };
    const result = analyzeFiwareNgsiV2(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure if an attribute is missing "value"', () => {
    const payload = {
      id: 'Room1',
      type: 'Room',
      temperature: {
        type: 'Number',
        metadata: {},
      },
    };
    const result = analyzeFiwareNgsiV2(payload);
    expect(result.success).toBe(false);
  });

  it('should return success if an attribute is a primitive value (keyValues format)', () => {
    const payload = {
      id: 'Room1',
      type: 'Room',
      temperature: 23,
    };
    const result = analyzeFiwareNgsiV2(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.FIWARE_NGSI_V2);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return failure for an empty object', () => {
    const payload = {};
    const result = analyzeFiwareNgsiV2(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for an empty array', () => {
    const payload: Readonly<Array<Record<string, unknown>>> = [];
    const result = analyzeFiwareNgsiV2(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a non-object/non-array payload (string)', () => {
    const payload = 'not a json' as unknown as Readonly<
      Record<string, unknown>
    >;
    const result = analyzeFiwareNgsiV2(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a non-object/non-array payload (number)', () => {
    const payload = 123 as unknown as Readonly<Record<string, unknown>>;
    const result = analyzeFiwareNgsiV2(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a mixed array (some non-NGSI-V2 entities)', () => {
    const payload = [
      {
        id: 'Room1',
        type: 'Room',
        temperature: {
          value: 23,
          type: 'Number',
        },
      },
      {
        key: 'value', // Not an NGSI-V2 entity
      },
    ];
    const result = analyzeFiwareNgsiV2(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a Map Style JSON payload (not NGSI-V2)', () => {
    const mapStylePayload = {
      version: 8,
      sources: {},
      layers: [],
    };
    const result = analyzeFiwareNgsiV2(mapStylePayload);
    expect(result.success).toBe(false);
  });
});
