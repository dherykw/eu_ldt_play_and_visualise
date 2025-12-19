// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Victor J. Ruiperez
 *   Luis Aviles
 *   Víctor Joaquín Ruipérez Oya
 */
import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface CookiePolicyAttributes {
  id: string;
  user_id: string;
  acceptance_datetime: Date;
  cookie_id: string;
  created_at?: Date;
  updated_at?: Date;
}

interface CookiePolicyCreationAttributes
  extends Optional<
    CookiePolicyAttributes,
    'id' | 'created_at' | 'updated_at'
  > {}

export class CookiePolicy extends BaseModel<
  CookiePolicyAttributes,
  CookiePolicyCreationAttributes
> {
  static initialize(sequelize: SequelizePkg.Sequelize) {
    CookiePolicy.init(
      {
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
      },
      {
        sequelize,
        tableName: 'cookie_policy',
        timestamps: true,
        underscored: false,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      }
    );
  }

  static associate(models: any) {
    CookiePolicy.belongsTo(models.Cookie, {
      foreignKey: 'cookie_id',
      as: 'cookies',
    });
  }
}

export default CookiePolicy;
