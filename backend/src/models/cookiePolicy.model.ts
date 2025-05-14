import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model';

const { DataTypes } = SequelizePkg;

interface CookiePolicyAttributes {
  id: string;
  user_id: string;
  acceptance_datetime: Date;
  cookie_id: string;
  municipality_id: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface CookiePolicyCreationAttributes
  extends Optional<CookiePolicyAttributes, 'id'> {}

export class CookiePolicy
  extends BaseModel<CookiePolicyAttributes, CookiePolicyCreationAttributes>
  implements CookiePolicyAttributes
{
  public id!: string;

  public user_id!: string;

  public acceptance_datetime!: Date;

  public cookie_id!: string;

  public municipality_id!: string;

  public createdAt!: Date;

  public updatedAt!: Date;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    CookiePolicy.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        user_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        acceptance_datetime: {
          type: DataTypes.DATE,
          allowNull: false,
        },
        municipality_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        cookie_id: {
          type: DataTypes.UUID,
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
        tableName: 'cookiePolicy',
        timestamps: true,
        createdAt: 'createdAt',
        updatedAt: 'updatedAt',
      }
    );
  }

  static associate(models: any) {
    CookiePolicy.belongsTo(models.CookiePolicy, {
      foreignKey: 'cookie_id',
      as: 'cookie',
    });
  }
}
