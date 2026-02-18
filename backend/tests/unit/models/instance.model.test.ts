// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataTypes } from 'sequelize';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Instance } from '../../../src/models/instance.model';

vi.mock('../../../src/models/base.model.js', () => {
  class MockBaseModel {
    static init() {}

    static associate() {}

    static belongsToMany() {}

    static hasMany() {}

    static belongsTo() {}

    static hasOne() {}
  }
  return {
    BaseModel: MockBaseModel,
  };
});

describe('Instance Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(Instance, 'init');
  const belongsToSpy = vi.spyOn(Instance, 'belongsTo');
  const hasOneSpy = vi.spyOn(Instance, 'hasOne');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      Instance.initialize(mockSequelize);

      expect(initSpy).toHaveBeenCalledOnce();

      const expectedAttributes = {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        report_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'instance',
        timestamps: false,
        indexes: [
          {
            fields: ['report_id'],
          },
          {
            fields: ['created_at'],
          },
        ],
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        Report: 'MockReportModel',
        Document: 'MockDocumentModel',
      };

      Instance.associate(mockModels);

      expect(belongsToSpy).toHaveBeenCalledOnce();
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.Report, {
        foreignKey: 'report_id',
        as: 'report',
      });

      expect(hasOneSpy).toHaveBeenCalledOnce();
      expect(hasOneSpy).toHaveBeenCalledWith(mockModels.Document, {
        foreignKey: 'instance_id',
        as: 'document',
      });
    });
  });
});
