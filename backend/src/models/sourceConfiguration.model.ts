import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';
import { SourceType } from '../types/dataSource.types.js';

const { DataTypes } = SequelizePkg;

interface SourceConfigurationAttributes {
  id: string;
  datasource_id: string;
  source_type_id: SourceType; // Cambiado a SourceType
  url: string;
}

interface SourceConfigurationCreationAttributes
  extends Optional<SourceConfigurationAttributes, 'id'> {}

export class SourceConfiguration
  extends BaseModel<
    SourceConfigurationAttributes,
    SourceConfigurationCreationAttributes
  >
  implements SourceConfigurationAttributes
{
  declare id: string;

  declare datasource_id: string;

  declare source_type_id: SourceType;

  declare url: string;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    SourceConfiguration.init(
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
        source_type_id: {
          type: DataTypes.ENUM(...Object.values(SourceType)),
          allowNull: false,
        },
        url: {
          type: DataTypes.STRING,
          allowNull: false,
        },
      },
      {
        sequelize,
        tableName: 'source_configuration',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    SourceConfiguration.belongsTo(models.DataSource, {
      foreignKey: 'datasource_id',
      targetKey: 'id',
    });
  }
}
