import SequelizePkg, { Optional } from 'sequelize';
import { sequelize } from '../config/db';

const { Model, DataTypes } = SequelizePkg;

interface CookiesPolicyAttributes {
  user_id: string;
  date: Date;
  content: string;
  municipality_id: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface CookiesPolicyCreationAttributes
  extends Optional<CookiesPolicyAttributes, 'createdAt' | 'updatedAt'> {}

export class CookiesPolicy
  extends Model<CookiesPolicyAttributes, CookiesPolicyCreationAttributes>
  implements CookiesPolicyAttributes
{
  public user_id!: string;

  public date!: Date;

  public content!: string;

  public municipality_id!: string;

  public createdAt!: Date;

  public updatedAt!: Date;

  static initialize(sequelizeInstance: SequelizePkg.Sequelize) {
    CookiesPolicy.init(
      {
        user_id: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        date: {
          type: DataTypes.DATE,
          allowNull: false,
        },
        content: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        municipality_id: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        createdAt: {
          type: DataTypes.DATE,
          defaultValue: DataTypes.NOW,
        },
        updatedAt: {
          type: DataTypes.DATE,
          defaultValue: DataTypes.NOW,
        },
      },
      {
        sequelize: sequelizeInstance,
        tableName: 'cookies_policy',
        timestamps: true,
      }
    );
  }
}

CookiesPolicy.initialize(sequelize);
