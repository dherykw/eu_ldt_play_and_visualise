import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface SourceConfigurationAttributes {
  id: string;
  datasource_id: string;
  source_type_id: string;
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
  public id!: string;

  public datasource_id!: string;

  public source_type_id!: string;

  public url!: string;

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
          type: DataTypes.UUID,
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
    SourceConfiguration.belongsTo(models.SourceType, {
      foreignKey: 'source_type_id',
      targetKey: 'id',
    });
    SourceConfiguration.belongsTo(models.DataSource, {
      foreignKey: 'datasource_id',
      targetKey: 'id',
    });
  }
}
