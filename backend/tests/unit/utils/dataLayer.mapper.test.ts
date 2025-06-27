import { describe, expect, it } from 'vitest';
import {
  DataLayerConfiguration,
  DataLayerType,
} from '../../../src/types/dataLayer.types';
import { toDataLayerResponse } from '../../../src/utils/datalayer.mapper';

const mockDataLayerType: DataLayerType = 'BASE';
const mockConfiguration: DataLayerConfiguration = { nu: 'string' };

describe('toDataLayerResponse', () => {
  it('should correctly transform dataLayer and scope into DataLayerResponse', () => {
    const mockDataLayer = {
      dataValues: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Test Layer',
        owner_id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        datasource_id: '61f5ea2d-515f-4688-b5f1-ed72f2ca2da5',
        type: mockDataLayerType,
        configuration: mockConfiguration,
      },
    };

    const mockScope = {
      dataValues: {
        scope_type: 'UNIVERSAL',
        municipality_id: '987fcdeb-9f7a-4d1e-8c9a-5b6d7e2f3a4b',
      },
    };

    const result = toDataLayerResponse(mockDataLayer, mockScope);

    expect(result).toMatchObject({
      id: mockDataLayer.dataValues.id,
      name: mockDataLayer.dataValues.name,
      owner: mockDataLayer.dataValues.owner_id,
      dataSource: mockDataLayer.dataValues.datasource_id,
      scope: {
        type: mockScope.dataValues.scope_type,
        municipality: mockScope.dataValues.municipality_id,
      },
      type: mockDataLayer.dataValues.type,
      configuration: mockDataLayer.dataValues.configuration,
    });

    expect(typeof result.id).toBe('string');
    expect(typeof result.name).toBe('string');
    expect(typeof result.owner).toBe('string');
    expect(typeof result.dataSource).toBe('string');
    expect(typeof result.scope.type).toBe('string');
    expect(typeof result.scope.municipality).toBe('string');
    expect(result.type).toBe(mockDataLayerType);
    expect(result.configuration).toEqual(mockConfiguration);
  });

  it('should handle missing municipality_id as undefined', () => {
    const mockDataLayer = {
      dataValues: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Test Layer',
        owner_id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        datasource_id: '61f5ea2d-515f-4688-b5f1-ed72f2ca2da5',
        type: mockDataLayerType,
        configuration: mockConfiguration,
      },
    };

    const mockScope = {
      dataValues: {
        scope_type: 'UNIVERSAL',
        municipality_id: undefined,
      },
    };

    const result = toDataLayerResponse(mockDataLayer, mockScope);

    expect(result.scope.municipality).toBeUndefined();
  });
});
