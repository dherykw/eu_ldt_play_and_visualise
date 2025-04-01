import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model';

const { DataTypes } = SequelizePkg;

interface SourceTypeAttributes {
  id: string;
  name: string;
}

interface SourceTypeCreationAttributes
  extends Optional<SourceTypeAttributes, 'id'> {}

export class SourceType
  extends BaseModel<SourceTypeAttributes, SourceTypeCreationAttributes>
    implements SourceTypeAttributes
{
  public id!: string;
  public name!: string;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    SourceType.init(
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
        tableName: 'source_type',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    SourceType.hasMany(models.SourceConfiguration, {
      foreignKey: 'source_type_id',
      sourceKey: 'id',
    });
  }
}
