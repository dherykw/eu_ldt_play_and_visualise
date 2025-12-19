// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Victor J. Ruiperez
 *   Víctor Joaquín Ruipérez Oya
 */
import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

export interface DataSourceAttributes {
  id: string;
  name: string;
  created_at?: Date;
  updated_at?: Date;
  Municipalities?: any[];
  DataLayers?: any[];
}

interface DataSourceCreationAttributes
  extends Optional<DataSourceAttributes, 'id' | 'created_at' | 'updated_at'> {
  Municipalities?: any[];
  DataLayers?: any[];
}

export class DataSource extends BaseModel<
  DataSourceAttributes,
  DataSourceCreationAttributes
> {
  [x: string]: any;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    DataSource.init(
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
        tableName: 'datasource',
        timestamps: true,
        underscored: false,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      }
    );
  }

  static associate(models: any) {
    DataSource.belongsToMany(models.Municipality, {
      through: 'municipality_datasource',
      foreignKey: 'datasource_id',
      otherKey: 'municipality_id',
      timestamps: false,
    });
    DataSource.hasMany(models.DataLayer, {
      foreignKey: 'datasource_id',
      sourceKey: 'id',
    });
    DataSource.hasOne(models.SourceConfiguration, {
      foreignKey: 'datasource_id',
      as: 'SourceConfiguration',
    });
    DataSource.hasOne(models.SecurityConfiguration, {
      foreignKey: 'datasource_id',
      as: 'SecurityConfiguration',
    });
  }
}
