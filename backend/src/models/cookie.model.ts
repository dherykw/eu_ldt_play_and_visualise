// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Victor J. Ruiperez
 *   Víctor Joaquín Ruipérez Oya
 */
import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface CookieAttributes {
  id: string;
  name: string;
  created_at?: Date;
  updated_at?: Date;
  deletedAt?: Date;
}

interface CookieCreationAttributes
  extends Optional<
    CookieAttributes,
    'id' | 'created_at' | 'updated_at' | 'deletedAt'
  > {}

export class Cookie extends BaseModel<
  CookieAttributes,
  CookieCreationAttributes
> {
  static initialize(sequelize: SequelizePkg.Sequelize) {
    Cookie.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        name: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        deletedAt: {
          type: DataTypes.DATE,
          allowNull: true,
        },
      },
      {
        sequelize,
        tableName: 'cookies',
        timestamps: true,
        underscored: true,
        deletedAt: 'deletedAt',
        paranoid: true,
      }
    );
  }
}

export default Cookie;
