// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Adriel García Díaz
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
  createdAt?: Date;
  updatedAt?: Date;
}

interface CookiePolicyCreationAttributes
  extends Optional<CookiePolicyAttributes, 'id' | 'createdAt' | 'updatedAt'> {}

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
        createdAt: {
          type: DataTypes.DATE,
          defaultValue: DataTypes.NOW,
        },
        updatedAt: {
          type: DataTypes.DATE,
          defaultValue: DataTypes.NOW,
        },
      },
      {
        sequelize,
        tableName: 'cookie_policy',
        timestamps: true,
        createdAt: 'createdAt',
        updatedAt: 'updatedAt',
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
