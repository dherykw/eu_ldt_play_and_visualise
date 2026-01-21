// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { Municipality } from '../../../../src/models/municipality.model';
import { processDeleteMunicipalityDependencies } from '../../../../src/services/deleteDependencies/deleteDependencies.service';
import {
  analyzeMunicipalitiesDependencies,
  cascadeDeleteMunicipality,
} from '../../../../src/services/deleteDependencies/deleteMunicipality.service';

vi.mock('../../../../src/models/municipality.model');
vi.mock('../../../../src/models/map.model');
vi.mock(
  '../../../../src/services/deleteDependencies/deleteDependencies.service'
);

describe('deleteMunicipality.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(processDeleteMunicipalityDependencies).mockResolvedValue(
      undefined
    );
  });

  describe('analyzeMunicipalitiesDependencies', () => {
    test('should throw error when municipalityId is not provided', async () => {
      await expect(analyzeMunicipalitiesDependencies('')).rejects.toThrow(
        'municipalityId is required'
      );
    });

    test('should throw error when municipalityId is null', async () => {
      await expect(
        analyzeMunicipalitiesDependencies(null as any)
      ).rejects.toThrow('municipalityId is required');
    });

    test('should return null when municipality is not found', async () => {
      const municipalityId = 'non-existent-id';
      vi.mocked(Municipality.findByPk).mockResolvedValueOnce(null);

      const result = await analyzeMunicipalitiesDependencies(municipalityId);

      expect(result).toBeNull();
      expect(Municipality.findByPk).toHaveBeenCalledWith(
        municipalityId,
        expect.objectContaining({
          include: expect.any(Array),
        })
      );
    });

    test('should fetch municipality with relations and return processed dependencies', async () => {
      const municipalityId = 'test-id';
      const mockMunicipality = {
        id: municipalityId,
        name: 'Test Municipality',
        toJSON: vi.fn().mockReturnValue({
          id: municipalityId,
          name: 'Test Municipality',
          Maps: [],
          created_at: new Date(),
          updated_at: new Date(),
        }),
      };

      vi.mocked(Municipality.findByPk).mockResolvedValueOnce(
        mockMunicipality as any
      );

      const result = await analyzeMunicipalitiesDependencies(municipalityId);

      expect(result).toBeDefined();
      expect(result?.Municipality.id).toBe(municipalityId);
      expect(Municipality.findByPk).toHaveBeenCalledWith(
        municipalityId,
        expect.any(Object)
      );
    });

    test('should include maps in the dependencies response', async () => {
      const municipalityId = 'test-id';
      const mapId = 'map-1';

      const mockMunicipality = {
        toJSON: vi.fn().mockReturnValue({
          id: municipalityId,
          name: 'Test Municipality',
          created_at: new Date(),
          updated_at: new Date(),
          Maps: [
            {
              id: mapId,
              name: 'Test Map',
              style_url: 'http://example.com',
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        }),
      };

      vi.mocked(Municipality.findByPk).mockResolvedValueOnce(
        mockMunicipality as any
      );

      const result = await analyzeMunicipalitiesDependencies(municipalityId);

      expect(result?.Municipality.Maps).toBeDefined();
      expect(result?.Municipality.Maps?.length).toBe(1);
      expect(result?.Municipality.Maps?.[0].id).toBe(mapId);
    });
  });

  describe('cascadeDeleteMunicipality', () => {
    test('should handle municipality without throwing errors', async () => {
      const mockDependencies = {
        Municipality: {
          id: 'test-id',
          name: 'Test Municipality',
          Maps: [],
          actions: 'remove',
          created_at: new Date(),
          updated_at: new Date(),
        },
      };
      const userId = 'user-123';
      const transaction = { commit: vi.fn(), rollback: vi.fn() };

      await expect(
        cascadeDeleteMunicipality(mockDependencies as any, userId, transaction)
      ).resolves.not.toThrow();
    });

    test('should handle municipality with dependencies without throwing errors', async () => {
      const mockDependencies = {
        Municipality: {
          id: 'test-id',
          name: 'Test Municipality',
          Maps: [
            {
              id: 'map-1',
              name: 'Test Map',
              actions: 'disassociate',
            },
          ],
          actions: 'disassociate',
          created_at: new Date(),
          updated_at: new Date(),
        },
      };
      const userId = 'user-123';
      const transaction = { commit: vi.fn(), rollback: vi.fn() };

      await expect(
        cascadeDeleteMunicipality(mockDependencies as any, userId, transaction)
      ).resolves.not.toThrow();
    });
  });
});
