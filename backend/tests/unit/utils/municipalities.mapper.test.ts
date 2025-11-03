// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it } from 'vitest';
import {
  toMunicipalityResponse,
  toMunicipalityTechnicianResponse,
} from '../../../src/utils/municipalities.mapper';

describe('municipalities.mapper', () => {
  describe('toMunicipalityResponse', () => {
    it('should correctly map municipality data with DataSources as an array of objects', () => {
      const mockMunicipality = {
        dataValues: {
          id: 'muni-001',
          name: 'Test Municipality',
          region: 'Test Region',
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
          DataSources: [
            { dataValues: { id: 'ds-001', name: 'DataSource 1' } },
            { id: 'ds-002', name: 'DataSource 2' },
          ],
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
        dataSources: [
          { id: 'ds-001', name: 'DataSource 1' },
          { id: 'ds-002', name: 'DataSource 2' },
        ],
      });
    });

    it('should correctly map municipality data with DataSources as an array of strings', () => {
      const mockMunicipality = {
        dataValues: {
          id: 'muni-002',
          name: 'Another Municipality',
          region: 'Another Region',
          minLatitude: 11,
          minLongitude: 21,
          maxLatitude: 31,
          maxLongitude: 41,
          DataSources: ['ds-003', 'ds-004'],
        },
      };

      const result = toMunicipalityResponse(mockMunicipality);

      expect(result).toEqual({
        id: 'muni-002',
        name: 'Another Municipality',
        region: 'Another Region',
        geographicalBoundary: {
          minLatitude: 11,
          minLongitude: 21,
          maxLatitude: 31,
          maxLongitude: 41,
        },
        dataSources: [{ id: 'ds-003' }, { id: 'ds-004' }],
      });
    });

    it('should correctly map municipality data with no DataSources', () => {
      const mockMunicipality = {
        dataValues: {
          id: 'muni-003',
          name: 'Municipality without DataSources',
          region: 'No DataSources Region',
          minLatitude: 12,
          minLongitude: 22,
          maxLatitude: 32,
          maxLongitude: 42,
        },
      };

      const result = toMunicipalityResponse(mockMunicipality);

      expect(result).toEqual({
        id: 'muni-003',
        name: 'Municipality without DataSources',
        region: 'No DataSources Region',
        geographicalBoundary: {
          minLatitude: 12,
          minLongitude: 22,
          maxLatitude: 32,
          maxLongitude: 42,
        },
        dataSources: [],
      });
    });
  });

  describe('toMunicipalityTechnicianResponse', () => {
    it('should correctly map municipality data to MunicipalityTechnicianResponse', () => {
      const mockMunicipality = {
        dataValues: {
          id: 'tech-muni-001',
          name: 'Technician Municipality',
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      };

      const result = toMunicipalityTechnicianResponse(mockMunicipality);

      expect(result).toEqual({
        id: 'tech-muni-001',
        name: 'Technician Municipality',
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
