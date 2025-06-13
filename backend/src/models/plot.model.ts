import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface PlotAttributes {
  id: string;
  name: string;
  data_layer_id: string;
  association_type: string;
  plot_type: string;
  owner_id: string;
  configuration: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface PlotCreationAttributes extends Optional<PlotAttributes, 'id'> {}

export class Plot
  extends BaseModel<PlotAttributes, PlotCreationAttributes>
  implements PlotAttributes
{
  public id!: string;

  public name!: string;

  public data_layer_id!: string;

  public association_type!: string;

  public plot_type!: string;

  public owner_id!: string;

  public configuration!: string;

  public createdAt!: Date;

  public updatedAt!: Date;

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
          type: DataTypes.STRING,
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
      },
      {
        sequelize,
        tableName: 'plot',
        timestamps: true,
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
