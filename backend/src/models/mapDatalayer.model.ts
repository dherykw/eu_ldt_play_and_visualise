// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Victor J. Ruiperez
 *   Víctor Joaquín Ruipérez Oya
 */
import SequelizePkg, { Optional } from 'sequelize';
import { DataLayerConfiguration } from '../types/dataLayer.types.js';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

export interface MapDatalayerAttributes {
  id: string;
  map_id: string;
  datalayer_id: string;
  key: string;
  configuration: DataLayerConfiguration;
  created_at?: Date;
  updated_at?: Date;
}

interface MapDatalayerCreationAttributes
  extends Optional<MapDatalayerAttributes, 'id' | 'map_id'> {}

export class MapDatalayer extends BaseModel<
  MapDatalayerAttributes,
  MapDatalayerCreationAttributes
> {
  declare id: string;

  declare datalayer_id: string;

  declare key: string;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    MapDatalayer.init(
      {
        id: {
          type: DataTypes.UUID,
          allowNull: false,
          unique: true,
          defaultValue: DataTypes.UUIDV4,
        },
        map_id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
        },
        datalayer_id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
        },
        key: {
          type: DataTypes.UUID,
          primaryKey: true,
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
        tableName: 'map_datalayer',
        timestamps: true,
        underscored: false,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      }
    );
  }

  static associate(models: any) {
    MapDatalayer.belongsTo(models.Map, {
      foreignKey: 'map_id',
      targetKey: 'id',
    });
    MapDatalayer.belongsTo(models.DataLayer, {
      foreignKey: 'datalayer_id',
      targetKey: 'id',
    });
  }
}
