import { describe, expect, it } from 'vitest';
import {
  toDataLayerResponse,
  toDataLayerListResponse,
} from '../../../src/utils/datalayer.mapper';

describe('datalayer.mapper', () => {
  describe('toDataLayerResponse', () => {
    it('should correctly map dataLayer and scope to DataLayerResponse', () => {
      const mockDataLayer = {
        dataValues: {
          id: 'dl-123',
          name: 'Test DataLayer',
          owner_id: 'owner-456',
          datasource_id: 'ds-789',
          type: 'Vector',
          configuration: { key: 'value' },
        },
      };
      const mockScope = {
        dataValues: {
          scope_type: 'Municipality',
          municipality_id: 'muni-001',
        },
      };

      const result = toDataLayerResponse(mockDataLayer, mockScope);

      expect(result).toEqual({
        id: 'dl-123',
        name: 'Test DataLayer',
        owner: 'owner-456',
        dataSource: 'ds-789',
        scope: {
          type: 'Municipality',
          municipality: 'muni-001',
        },
        type: 'Vector',
        configuration: { key: 'value' },
      });
    });
  });

  describe('toDataLayerListResponse', () => {
    it('should correctly map dataLayer, scope, and datasource to DataLayerResponse', () => {
      const mockDataLayer = {
        dataValues: {
          id: 'dl-123',
          name: 'Test DataLayer',
          owner_id: 'owner-456',
          datasource_id: 'ds-789', // This should be ignored in favor of datasource.name
          type: 'Vector',
          configuration: { key: 'value' },
        },
      };
      const mockScope = {
        dataValues: {
          scope_type: 'Municipality',
          municipality_id: 'muni-001',
        },
      };
      const mockDatasource = {
        dataValues: {
          name: 'MyDataSourceName',
        },
      };

      const result = toDataLayerListResponse(
        mockDataLayer,
        mockScope,
        mockDatasource
      );

      expect(result).toEqual({
        id: 'dl-123',
        name: 'Test DataLayer',
        owner: 'owner-456',
        dataSource: 'MyDataSourceName', // Verify this comes from datasource.name
        scope: {
          type: 'Municipality',
          municipality: 'muni-001',
        },
        type: 'Vector',
        configuration: { key: 'value' },
      });
    });
  });
});
