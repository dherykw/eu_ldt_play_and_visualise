import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model';

const { DataTypes } = SequelizePkg;

interface MapAttributes {
  id: string;
  name: string;
  owner_id: string;
  scope_type: string;
  configuration: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface MapCreationAttributes
  extends Optional<MapAttributes, 'id'> {}

export class Map
  extends BaseModel<MapAttributes, MapCreationAttributes>
    implements MapAttributes
{
  public id!: string;
  public name!: string;
  public owner_id!: string;
  public scope_type!: string;
  public configuration!: string;
  public createdAt!: Date;
  public updatedAt!: Date;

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
        configuration: {
          type: DataTypes.JSONB,
          allowNull: false,
        },
        createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        updatedAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
      },
      {
        sequelize,
        tableName: 'source_type',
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
    });
    Map.hasMany(models.Report, {
      foreignKey: 'map_id',
      sourceKey: 'id',
    });
    Map.belongsToMany(models.Plot, {
      through: 'map_plot',
      foreignKey: 'map_id',
      otherKey: 'plot_id',
    });
  }
}
