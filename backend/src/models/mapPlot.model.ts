import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';
import { DataLayerConfiguration } from '../types/dataLayer.types.js';

const { DataTypes } = SequelizePkg;

interface MapPlotAttributes {
  map_id: string;
  plot_id: string;
  configuration: DataLayerConfiguration;
}

interface MapPlotCreationAttributes
  extends Optional<MapPlotAttributes, 'map_id'> {}

export class MapPlot
  extends BaseModel<MapPlotAttributes, MapPlotCreationAttributes>
  implements MapPlotAttributes
{
  public map_id!: string;

  public plot_id!: string;

  public configuration!: DataLayerConfiguration;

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
