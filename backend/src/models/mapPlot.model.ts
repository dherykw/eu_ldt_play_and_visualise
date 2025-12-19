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
import { DataLayerConfiguration } from '../types/dataLayer.types.js';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

export interface MapPlotAttributes {
  map_id: string;
  plot_id: string;
  configuration: DataLayerConfiguration;
}

interface MapPlotCreationAttributes
  extends Optional<MapPlotAttributes, 'map_id'> {}

export class MapPlot extends BaseModel<
  MapPlotAttributes,
  MapPlotCreationAttributes
> {
  static initialize(sequelize: SequelizePkg.Sequelize) {
    MapPlot.init(
      {
        map_id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
        },
        plot_id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
        },
        configuration: {
          type: DataTypes.JSONB,
          allowNull: false,
        },
      },
      {
        sequelize,
        tableName: 'map_plot',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    MapPlot.belongsTo(models.Map, {
      foreignKey: 'map_id',
      targetKey: 'id',
    });
    MapPlot.belongsTo(models.Plot, {
      foreignKey: 'plot_id',
      targetKey: 'id',
    });
  }
}
