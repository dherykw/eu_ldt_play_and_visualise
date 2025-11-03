// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Victor J. Ruiperez
 *   Víctor Joaquín Ruipérez Oya
 */
import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface UserMunicipalityAttributes {
  user_id: string;
  municipality_id: string;
}

interface UserMunicipalityCreationAttributes
  extends Optional<UserMunicipalityAttributes, 'user_id'> {}

export class UserMunicipality extends BaseModel<
  UserMunicipalityAttributes,
  UserMunicipalityCreationAttributes
> {
  static initialize(sequelize: SequelizePkg.Sequelize) {
    UserMunicipality.init(
      {
        user_id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
        },
        municipality_id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
        },
      },
      {
        sequelize,
        tableName: 'user_municipality',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    UserMunicipality.hasMany(models.DataLayer, {
      foreignKey: 'owner_id',
      sourceKey: 'user_id',
    });
    UserMunicipality.hasMany(models.Map, {
      foreignKey: 'owner_id',
      sourceKey: 'user_id',
    });
    UserMunicipality.hasMany(models.Plot, {
      foreignKey: 'owner_id',
      sourceKey: 'user_id',
    });
    UserMunicipality.belongsTo(models.Municipality, {
      foreignKey: 'municipality_id',
      targetKey: 'id',
    });
    UserMunicipality.hasMany(models.Report, {
      foreignKey: 'owner_id',
      sourceKey: 'user_id',
    });
  }
}
