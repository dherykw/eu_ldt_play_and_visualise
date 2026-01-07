// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it } from 'vitest';
import { toMunicipalityResponse } from '../../../src/utils/municipalities.mapper';

describe('municipalities.mapper', () => {
  describe('toMunicipalityResponse', () => {
    it('should correctly map municipality data', () => {
      const mockMunicipality = {
        dataValues: {
          id: 'muni-001',
          name: 'Test Municipality',
          region: 'Test Region',
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      };

      const result = toMunicipalityResponse(mockMunicipality);

      expect(result).toEqual({
        id: 'muni-001',
        name: 'Test Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      });
    });
  });
});
