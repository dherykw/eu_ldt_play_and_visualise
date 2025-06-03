import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface MapDatalayerAttributes {
  map_id: string;
  datalayer_id: string;
  display_order: number;
}

interface MapDatalayerCreationAttributes
  extends Optional<MapDatalayerAttributes, 'map_id'> {}

export class MapDatalayer
  extends BaseModel<MapDatalayerAttributes, MapDatalayerCreationAttributes>
  implements MapDatalayerAttributes
{
  public map_id!: string;

  public datalayer_id!: string;

  public display_order!: number;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    MapDatalayer.init(
      {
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
        display_order: {
          type: DataTypes.INTEGER,
          allowNull: false,
        },
      },
      {
        sequelize,
        tableName: 'map_datalayer',
        timestamps: false,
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
