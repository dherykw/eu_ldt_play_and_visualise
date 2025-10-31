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
import { analyzeNgsiLd } from '../../../../../../src/utils/apiResponseAnalyzer/analyzers/json/analyzeNgsiLd';

describe('analyzeNgsiLd', () => {
  it('should return success for a valid NGSI-LD payload with @context, id, and type only', () => {
    const payload = {
      '@context':
        'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-contexts/json-ld-contexts-full.jsonld',
      id: 'urn:ngsi-ld:Vehicle:A456',
      type: 'Vehicle',
    };
    const result = analyzeNgsiLd(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.NGSI_LD);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return success for a valid NGSI-LD payload with @context and properties', () => {
    const payload = {
      '@context':
        'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-contexts/json-ld-contexts-full.jsonld',
      id: 'urn:ngsi-ld:Vehicle:A456',
      type: 'Vehicle',
      brandName: {
        type: 'Property',
        value: 'Mercedes',
      },
      isParked: {
        type: 'Relationship',
        object: 'urn:ngsi-ld:ParkingSpot:SN1',
        observedAt: '2017-07-29T12:00:04Z',
        providedBy: {
          type: 'Relationship',
          object: 'urn:ngsi-ld:Person:Bob',
        },
      },
    };
    const result = analyzeNgsiLd(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.NGSI_LD);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return success for a valid NGSI-LD payload with nested properties and geoProperty', () => {
    const payload = {
      '@context':
        'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-contexts/json-ld-contexts-full.jsonld',
      id: 'urn:ngsi-ld:Building:store001',
      type: 'Building',
      address: {
        type: 'Property',
        value: {
          streetAddress: 'Bornholmer Straße 65',
          addressRegion: 'Berlin',
          addressLocality: 'Berlin',
          postalCode: '10439',
        },
        observedAt: '2018-09-21T12:00:00Z',
        country: {
          type: 'Property',
          value: 'Germany',
        },
      },
      location: {
        type: 'GeoProperty',
        value: {
          type: 'Point',
          coordinates: [13.3986, 52.5547],
        },
      },
    };
    const result = analyzeNgsiLd(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.NGSI_LD);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return success for a valid NGSI-LD array payload', () => {
    const payload = [
      {
        '@context':
          'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context-v1.8.jsonld',
        id: 'urn:ngsi-ld:air',
        type: 'AirQualityObserved',
        co: {
          type: 'Property',
          value: 10,
          observedAt: '2025-04-07T12:00:00Z',
          unitCode: 'GQ',
        },
        name: { type: 'Property', value: 'Test Air Entity' },
        location: {
          type: 'GeoProperty',
          value: { type: 'Point', coordinates: [10.4, -10.4] },
        },
      },
      {
        '@context':
          'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context-v1.8.jsonld',
        id: 'urn:ngsi-ld:air2',
        type: 'AirQualityObserved',
        co: {
          type: 'Property',
          value: 12,
          observedAt: '2025-04-07T13:00:00Z',
          unitCode: 'GQ',
        },
        name: { type: 'Property', value: 'Test Air Entity 2' },
        location: {
          type: 'GeoProperty',
          value: { type: 'Point', coordinates: [11.4, -11.4] },
        },
      },
    ];
    const result = analyzeNgsiLd(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.NGSI_LD);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return failure for a generic JSON object without NGSI-LD characteristics', () => {
    const payload = {
      key1: 'value1',
      key2: 123,
    };
    const result = analyzeNgsiLd(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for an empty object', () => {
    const payload = {};
    const result = analyzeNgsiLd(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a non-object payload (string)', () => {
    const payload = 'not a json' as unknown as Readonly<
      Record<string, unknown>
    >;
    const result = analyzeNgsiLd(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a non-object payload (array)', () => {
    const payload = [1, 2, 3] as unknown as Readonly<Record<string, unknown>>;
    const result = analyzeNgsiLd(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a payload with @context but no NGSI-LD properties', () => {
    const payload = {
      '@context': 'some-context',
      otherKey: 'otherValue',
    };
    const result = analyzeNgsiLd(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a payload with id and type but missing @context', () => {
    const payload = {
      id: 'urn:ngsi-ld:Vehicle:A456',
      type: 'Vehicle',
      brandName: {
        type: 'Property',
        value: 'Mercedes',
      },
    };
    const result = analyzeNgsiLd(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a payload with id and type but no NGSI-LD properties', () => {
    const payload = {
      id: 'some-id',
      type: 'some-type',
      otherKey: 'otherValue',
    };
    const result = analyzeNgsiLd(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a payload with properties but missing type or value', () => {
    const payload = {
      id: 'urn:ngsi-ld:Vehicle:A456',
      type: 'Vehicle',
      brandName: {
        value: 'Mercedes', // Missing type
      },
    };
    const result = analyzeNgsiLd(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a payload with properties where type is not an object', () => {
    const payload = {
      id: 'urn:ngsi-ld:Vehicle:A456',
      type: 'Vehicle',
      brandName: 'Mercedes', // Not an object
    };
    const result = analyzeNgsiLd(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a payload with core fields and non-NGSI-LD attributes', () => {
    const payload = {
      '@context':
        'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-contexts/json-ld-contexts-full.jsonld',
      id: 'urn:ngsi-ld:Vehicle:A456',
      type: 'Vehicle',
      invalidAttribute: 'justAString',
      anotherInvalid: {
        someKey: 'someValue',
      },
    };
    const result = analyzeNgsiLd(payload);
    expect(result.success).toBe(false);
  });
});
