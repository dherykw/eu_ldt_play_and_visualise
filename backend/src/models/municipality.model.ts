// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Victor J. Ruiperez
 *   Luis Aviles
 *   Víctor Joaquín Ruipérez Oya
 */
import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';
import { DataSource } from './dataSource.model.js';

const { DataTypes } = SequelizePkg;

export interface MunicipalityAttributes {
  id: string;
  name: string;
  region: string;
  minLatitude: number;
  minLongitude: number;
  maxLatitude: number;
  maxLongitude: number;
  created_at?: Date;
  updated_at?: Date;
  DataSources?: DataSource[];
}

interface MunicipalityCreationAttributes
  extends Optional<MunicipalityAttributes, 'id' | 'created_at' | 'updated_at'> {
  DataSources?: any[];
}

export class Municipality extends BaseModel<
  MunicipalityAttributes,
  MunicipalityCreationAttributes
> {
  [x: string]: any;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    Municipality.init(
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
        region: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        minLatitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
          field: 'min_latitude',
        },
        minLongitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
          field: 'min_longitude',
        },
        maxLatitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
          field: 'max_latitude',
        },
        maxLongitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
          field: 'max_longitude',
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
        tableName: 'municipality',
        timestamps: true,
        underscored: false,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      }
    );
  }

  static associate(models: any) {
    Municipality.belongsToMany(models.DataSource, {
      through: 'municipality_datasource',
      foreignKey: 'municipality_id',
      otherKey: 'datasource_id',
      timestamps: false,
    });
    Municipality.belongsToMany(models.Map, {
      through: 'municipality_map',
      foreignKey: 'municipality_id',
      otherKey: 'map_id',
      timestamps: false,
    });
    Municipality.hasMany(models.UserMunicipality, {
      foreignKey: 'municipality_id',
      sourceKey: 'id',
    });
  }
}
