import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';
import { DataSource } from './dataSource.model.js';

const { DataTypes } = SequelizePkg;

interface MunicipalityAttributes {
  id: string;
  name: string;
  region: string;
  minLatitude: number;
  minLongitude: number;
  maxLatitude: number;
  maxLongitude: number;
  createdAt?: Date;
  updatedAt?: Date;
  dataSources?: DataSource[];
}

interface MunicipalityCreationAttributes
  extends Optional<MunicipalityAttributes, 'id' | 'createdAt' | 'updatedAt'> {
  DataSources?: any[];
}

export class Municipality
  extends BaseModel<MunicipalityAttributes, MunicipalityCreationAttributes>
  implements MunicipalityAttributes
{
  public id!: string;

  public name!: string;

  public region!: string;

  public minLatitude!: number;

  public minLongitude!: number;

  public maxLatitude!: number;

  public maxLongitude!: number;

  public createdAt!: Date;

  public updatedAt!: Date;

  public readonly Datasources?: DataSource[];

  public setDatasources!: (datasources: DataSource[]) => Promise<void>;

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
        minLatitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
          field: 'min_latitude',
        },
        minLongitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
          field: 'min_longitude',
        },
        maxLatitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
          field: 'max_latitude',
        },
        maxLongitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
          field: 'max_longitude',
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
      timestamps: false,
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
