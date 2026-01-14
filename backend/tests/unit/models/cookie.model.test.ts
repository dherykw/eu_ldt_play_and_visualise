// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { DataTypes } from 'sequelize';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Cookie } from '../../../src/models/cookie.model';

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

describe('Cookie Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(Cookie, 'init');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      Cookie.initialize(mockSequelize);

      expect(initSpy).toHaveBeenCalledOnce();

      const expectedAttributes = {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        name: {
          type: DataTypes.STRING,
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
        deletedAt: {
          type: DataTypes.DATE,
          allowNull: true,
        },
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'cookies',
        timestamps: true,
        underscored: false,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deletedAt',
        paranoid: true,
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });
});
