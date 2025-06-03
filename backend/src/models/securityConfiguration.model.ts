import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface SecurityConfigurationAttributes {
  id: string;
  datasource_id: string;
  security_type_id: string;
  auth_server: string;
  client_id: string;
  client_secret: string;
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
  public id!: string;

  public datasource_id!: string;

  public security_type_id!: string;

  public auth_server!: string;

  public client_id!: string;

  public client_secret!: string;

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
          type: DataTypes.UUID,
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
    SecurityConfiguration.belongsTo(models.SecurityType, {
      foreignKey: 'security_type_id',
      as: 'security_type',
    });
  }
}
