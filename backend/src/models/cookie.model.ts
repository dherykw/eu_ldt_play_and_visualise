// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Adriel García Díaz
 *   Victor J. Ruiperez
 *   Víctor Joaquín Ruipérez Oya
 */
import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface CookieAttributes {
  id: string;
  name: string;
  createdAt?: Date;
  deletedAt?: Date;
}

interface CookieCreationAttributes
  extends Optional<CookieAttributes, 'id' | 'createdAt' | 'deletedAt'> {}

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
        createdAt: {
          type: DataTypes.DATE,
          defaultValue: DataTypes.NOW,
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
        createdAt: 'createdAt',
        updatedAt: false,
        deletedAt: 'deletedAt',
        paranoid: true,
      }
    );
  }
}

export default Cookie;
