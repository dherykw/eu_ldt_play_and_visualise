// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 */
import { describe, expect, it } from 'vitest';
import { toDataLayerResponse } from '../../../src/utils/datalayer.mapper';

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
      const mockDatasource = {
        dataValues: {
          id: 'ds-789',
          name: 'MyDataSourceName',
        },
      };

      const result = toDataLayerResponse(mockDataLayer, mockDatasource);

      expect(result).toEqual({
        id: 'dl-123',
        name: 'Test DataLayer',
        owner: 'owner-456',
        dataSource: {
          id: 'ds-789',
          name: 'MyDataSourceName',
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
      const mockDatasource = {
        dataValues: {
          id: 'ds-789',
          name: 'MyDataSourceName',
        },
      };

      const result = toDataLayerResponse(mockDataLayer, mockDatasource);

      expect(result).toEqual({
        id: 'dl-123',
        name: 'Test DataLayer',
        owner: 'owner-456',
        dataSource: {
          id: 'ds-789',
          name: 'MyDataSourceName',
        },
        type: 'Vector',
        configuration: { key: 'value' },
      });
    });
  });
});
