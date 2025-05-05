import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model';

const { DataTypes } = SequelizePkg;

interface MunicipalityAttributes {
  id: string;
  name: string;
  region: string;
  min_latitude: number;
  min_longitude: number;
  max_latitude: number;
  max_longitude: number;
  createdAt?: Date;
  updatedAt?: Date;
}

interface MunicipalityCreationAttributes
  extends Optional<MunicipalityAttributes, 'id' | 'createdAt' | 'updatedAt'> {}

export class Municipality
  extends BaseModel<MunicipalityAttributes, MunicipalityCreationAttributes>
  implements MunicipalityAttributes
{
  public id!: string;

  public name!: string;

  public region!: string;

  public min_latitude!: number;

  public min_longitude!: number;

  public max_latitude!: number;

  public max_longitude!: number;

  public createdAt!: Date;

  public updatedAt!: Date;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    Municipality.init(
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
        region: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        min_latitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
        },
        min_longitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
        },
        max_latitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
        },
        max_longitude: {
          type: DataTypes.FLOAT,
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
        tableName: 'municipality',
        timestamps: true,
        createdAt: 'createdAt',
        updatedAt: 'updatedAt',
      }
    );
  }

  static associate(models: any) {
    Municipality.belongsToMany(models.DataSource, {
      through: 'municipality_datasource',
      foreignKey: 'municipality_id',
      otherKey: 'datasource_id',
    });
    Municipality.hasMany(models.UserMunicipality, {
      foreignKey: 'municipality_id',
      sourceKey: 'id',
    });
    Municipality.hasMany(models.DatalayerScope, {
      foreignKey: 'municipality_id',
      sourceKey: 'id',
    });
  }
}
