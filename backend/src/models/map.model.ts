// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Victor J. Ruiperez
 *   Víctor Joaquín Ruipérez Oya
 */
import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

export interface MapAttributes {
  id: string;
  name: string;
  owner_id: string;
  scope_type: string;
  description: string;
  style_url: string;
  map_image: string;
  created_at: Date;
  updated_at: Date;
  Plots?: any[];
  DataLayers?: any[];
  Municipalities?: any[];
  restricted_read?: string[];
  restricted_write?: string[];
}

interface MapCreationAttributes
  extends Optional<MapAttributes, 'id' | 'created_at' | 'updated_at'> {
  Plots?: any[];
  DataLayers?: any[];
  Municipalities?: any[];
}

export class Map
  extends BaseModel<MapAttributes, MapCreationAttributes>
  implements MapAttributes {
  [x: string]: any;

  declare id: string;

  declare name: string;

  declare owner_id: string;

  declare scope_type: string;

  declare description: string;

  declare style_url: string;

  declare map_image: string;

  declare restricted_read?: string[];

  declare restricted_write?: string[];

  declare created_at: Date;

  declare updated_at: Date;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    Map.init(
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
        owner_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        scope_type: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        description: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        style_url: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        map_image: {
          type: DataTypes.TEXT,
          allowNull: false,
        },
        restricted_read: {
          type: DataTypes.ARRAY(DataTypes.STRING),
          allowNull: true,
        },
        restricted_write: {
          type: DataTypes.ARRAY(DataTypes.STRING),
          allowNull: true,
        },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        updated_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
      },
      {
        sequelize,
        tableName: 'map',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    Map.belongsTo(models.UserMunicipality, {
      foreignKey: 'owner_id',
      targetKey: 'user_id',
    });
    Map.belongsToMany(models.DataLayer, {
      through: 'map_datalayer',
      foreignKey: 'map_id',
      otherKey: 'datalayer_id',
      timestamps: false,
    });
    Map.hasMany(models.MapDatalayer, {
      foreignKey: 'map_id',
      sourceKey: 'id',
      as: 'MapDatalayers',
    });
    Map.hasMany(models.Report, {
      foreignKey: 'map_id',
      sourceKey: 'id',
      as: 'Reports',
    });
    Map.belongsToMany(models.Plot, {
      through: 'map_plot',
      foreignKey: 'map_id',
      otherKey: 'plot_id',
      timestamps: false,
    });
    Map.belongsTo(models.DataLayer, {
      foreignKey: 'style_url',
      as: 'styleDataLayer',
    });
    Map.belongsToMany(models.Municipality, {
      through: 'municipality_map',
      foreignKey: 'map_id',
      otherKey: 'municipality_id',
      timestamps: false,
    });
  }
}
