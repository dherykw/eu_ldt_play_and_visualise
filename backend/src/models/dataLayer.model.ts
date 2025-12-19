// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 *   Victor J. Ruiperez
 *   Víctor Joaquín Ruipérez Oya
 */
import SequelizePkg, { Optional } from 'sequelize';
import {
  DataLayerConfiguration,
  DataLayerType,
} from '../types/dataLayer.types.js';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

export interface DataLayerAttributes {
  id: string;
  name: string;
  datasource_id: string;
  owner_id: string;
  type: DataLayerType;
  configuration: DataLayerConfiguration;
  created_at?: Date;
  updated_at?: Date;
}

interface DataLayerCreationAttributes
  extends Optional<DataLayerAttributes, 'id' | 'created_at' | 'updated_at'> {}

export class DataLayer
  extends BaseModel<DataLayerAttributes, DataLayerCreationAttributes>
  implements DataLayerAttributes
{
  declare id: string;

  declare name: string;

  declare datasource_id: string;

  declare owner_id: string;

  declare type: DataLayerType;

  declare configuration: DataLayerConfiguration;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    DataLayer.init(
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
        datasource_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        owner_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        type: {
          type: DataTypes.ENUM(...Object.values(DataLayerType)),
          allowNull: false,
        },
        configuration: {
          type: DataTypes.JSONB,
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
        tableName: 'datalayer',
        timestamps: true,
        underscored: false,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      }
    );
  }

  static associate(models: any) {
    DataLayer.belongsTo(models.DataSource, {
      foreignKey: 'datasource_id',
      as: 'datasource',
    });
    DataLayer.belongsTo(models.UserMunicipality, {
      foreignKey: 'owner_id',
      as: 'owner',
    });
    DataLayer.belongsToMany(models.Map, {
      through: 'map_datalayer',
      foreignKey: 'datalayer_id',
      otherKey: 'map_id',
    });
    DataLayer.hasMany(models.Plot, {
      foreignKey: 'data_layer_id',
      as: 'Plots',
    });
  }
}
