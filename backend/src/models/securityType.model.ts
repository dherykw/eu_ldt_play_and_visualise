import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model';

const { DataTypes } = SequelizePkg;

interface SecurityTypeAttributes {
  id: string;
  name: string;
}

interface SecurityTypeCreationAttributes
  extends Optional<SecurityTypeAttributes, 'id'> {}

export class SecurityType
  extends BaseModel<SecurityTypeAttributes, SecurityTypeCreationAttributes>
    implements SecurityTypeAttributes
{
  public id!: string;
  public name!: string;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    SecurityType.init(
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
        tableName: 'security_type',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    SecurityType.hasMany(models.SecurityConfiguration, {
      foreignKey: 'security_type_id',
      sourceKey: 'id',
    });
  }
}
