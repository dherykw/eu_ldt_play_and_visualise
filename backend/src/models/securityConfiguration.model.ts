import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';
import { SecurityType } from '../types/dataSource.types.js';

const { DataTypes } = SequelizePkg;

interface SecurityConfigurationAttributes {
  id: string;
  datasource_id: string;
  security_type_id: SecurityType;
  auth_server: string;
  client_id: string;
  client_secret: string;
  headers?: object;
}

interface SecurityConfigurationCreationAttributes
  extends Optional<SecurityConfigurationAttributes, 'id'> {}

export class SecurityConfiguration
  extends BaseModel<
    SecurityConfigurationAttributes,
    SecurityConfigurationCreationAttributes
  >
  implements SecurityConfigurationAttributes
{
  declare id: string;

  declare datasource_id: string;

  declare security_type_id: SecurityType;

  declare auth_server: string;

  declare client_id: string;

  declare client_secret: string;

  declare headers?: object;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    SecurityConfiguration.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        datasource_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        security_type_id: {
          type: DataTypes.ENUM(...Object.values(SecurityType)),
          allowNull: false,
        },
        auth_server: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        client_id: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        client_secret: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        headers: {
          type: DataTypes.JSONB,
          allowNull: true,
        },
      },
      {
        sequelize,
        tableName: 'security_configuration',
        timestamps: true,
      }
    );
  }

  static associate(models: any) {
    SecurityConfiguration.belongsTo(models.DataSource, {
      foreignKey: 'datasource_id',
      as: 'datasource',
    });
  }
}
