// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it } from 'vitest';
import { toSelectResponse } from '../../../src/utils/response.mapper.js';

describe('response.mapper', () => {
  describe('toSelectResponse', () => {
    it('should map entity with id and name correctly', () => {
      const mockEntity = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614674020',
          name: 'Test Entity',
        },
      };

      const result = toSelectResponse(mockEntity);

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614674020',
        name: 'Test Entity',
      });
    });

    it('should return "-" when name is empty', () => {
      const mockEntity = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614674020',
          name: '',
        },
      };

      const result = toSelectResponse(mockEntity);

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614674020',
        name: '-',
      });
    });

    it('should handle entity with numeric id as string', () => {
      const mockEntity = {
        dataValues: {
          id: '12345',
          name: 'Numeric ID Entity',
        },
      };

      const result = toSelectResponse(mockEntity);

      expect(result).toEqual({
        id: '12345',
        name: 'Numeric ID Entity',
      });
    });

    it('should preserve exact values from dataValues', () => {
      const mockEntity = {
        dataValues: {
          id: 'custom-id-format',
          name: 'Entity with Special Characters: @#$%',
        },
      };

      const result = toSelectResponse(mockEntity);

      expect(result.id).toBe(mockEntity.dataValues.id);
      expect(result.name).toBe(mockEntity.dataValues.name);
    });
  });
});
