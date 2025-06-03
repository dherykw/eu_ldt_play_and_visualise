import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface DataSourceAttributes {
  id: string;
  name: string;
}

interface DataSourceCreationAttributes
  extends Optional<DataSourceAttributes, 'id'> {}

export class DataSource
  extends BaseModel<DataSourceAttributes, DataSourceCreationAttributes>
  implements DataSourceAttributes
{
  public id!: string;

  public name!: string;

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
      },
      {
        sequelize,
        tableName: 'datasource',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    DataSource.belongsToMany(models.Municipality, {
      through: 'municipality_datasource',
      foreignKey: 'datasource_id',
      otherKey: 'municipality_id',
    });
    DataSource.hasMany(models.DataLayer, {
      foreignKey: 'datasource_id',
      sourceKey: 'id',
    });
  }
}
