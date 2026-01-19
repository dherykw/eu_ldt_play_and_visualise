// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Victor J. Ruiperez
 *   Víctor Joaquín Ruipérez Oya
 */
import SequelizePkg, { Optional } from 'sequelize';
import { PlotConfiguration, PlotType } from '../types/plots.type.js';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

export interface PlotAttributes {
  id: string;
  name: string;
  data_layer_id: string;
  association_type: string;
  plot_type: PlotType;
  owner_id: string;
  configuration: PlotConfiguration;
  created_at?: Date;
  updated_at?: Date;
}

interface PlotCreationAttributes extends Optional<PlotAttributes, 'id'> {}

export class Plot extends BaseModel<PlotAttributes, PlotCreationAttributes> {
  static initialize(sequelize: SequelizePkg.Sequelize) {
    Plot.init(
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
        data_layer_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        association_type: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        plot_type: {
          type: DataTypes.ENUM(...Object.values(PlotType)),
          allowNull: false,
        },
        owner_id: {
          type: DataTypes.UUID,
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
        tableName: 'plot',
        timestamps: true,
        underscored: false,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      }
    );
  }

  static associate(models: any) {
    Plot.belongsTo(models.DataLayer, {
      foreignKey: 'data_layer_id',
      as: 'dataLayer',
    });
    Plot.belongsTo(models.UserMunicipality, {
      foreignKey: 'owner_id',
      targetKey: 'user_id',
    });
    Plot.belongsToMany(models.Map, {
      through: 'map_plot',
      foreignKey: 'plot_id',
      otherKey: 'map_id',
    });
  }
}
