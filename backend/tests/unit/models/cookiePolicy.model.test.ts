// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataTypes } from 'sequelize';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CookiePolicy } from '../../../src/models/cookiePolicy.model';

vi.mock('../../../src/models/base.model.js', () => {
  class MockBaseModel {
    static init() {}

    static associate() {}

    static belongsToMany() {}

    static hasMany() {}

    static belongsTo() {}
  }
  return {
    BaseModel: MockBaseModel,
  };
});

describe('CookiePolicy Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(CookiePolicy, 'init');
  const belongsToSpy = vi.spyOn(CookiePolicy, 'belongsTo');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      CookiePolicy.initialize(mockSequelize);

      expect(initSpy).toHaveBeenCalledOnce();

      const expectedAttributes = {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        user_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        acceptance_datetime: {
          type: DataTypes.DATE,
          allowNull: false,
        },
        cookie_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        created_at: {
          type: DataTypes.DATE,
          field: 'created_at',
        },
        updated_at: {
          type: DataTypes.DATE,
          field: 'updated_at',
        },
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'cookie_policy',
        timestamps: true,
        underscored: false,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        Cookie: 'MockCookieModel',
      };

      CookiePolicy.associate(mockModels);

      expect(belongsToSpy).toHaveBeenCalledOnce();
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.Cookie, {
        foreignKey: 'cookie_id',
        as: 'cookies',
      });
    });
  });
});
