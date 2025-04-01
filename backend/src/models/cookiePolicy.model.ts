import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model';

const { DataTypes } = SequelizePkg;

interface CookiePolicyAttributes {
  id: string;
  content: string;
  createdAt?: Date;
  deletedAt?: Date;
}

interface CookiePolicyCreationAttributes
  extends Optional<CookiePolicyAttributes, 'id'> {}

export class CookiePolicy
  extends BaseModel<CookiePolicyAttributes, CookiePolicyCreationAttributes>
    implements CookiePolicyAttributes
{
  public id!: string;
  public content!: string;
  public createdAt!: Date;
  public deletedAt!: Date;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    CookiePolicy.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        content: {
          type: DataTypes.JSONB,
          allowNull: false,
        },
        createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        deletedAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
      },
      {
        sequelize,
        tableName: 'cookie_policy',
        timestamps: true,
        createdAt: 'createdAt',
        updatedAt: false,
        deletedAt: 'deletedAt',
      }
    );
  }

  static associate(models: any) {
    CookiePolicy.hasMany(models.Cookie, {
      foreignKey: 'policy_id',
      as: 'cookies',
    });
  }
}
