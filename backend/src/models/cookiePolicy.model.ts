import SequelizePkg from 'sequelize';
import { sequelize } from '../config/db';
import Cookie from './cookie.model';

const { Model, DataTypes } = SequelizePkg;

interface CookiePolicyAttributes {
  id: string;
  user_id: string;
  acceptance_datetime: Date;
  cookie_id: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

interface CookiePolicyCreationAttributes
  extends SequelizePkg.Optional<
    CookiePolicyAttributes,
    'id' | 'createdAt' | 'updatedAt'
  > {}

export class CookiePolicy
  extends Model<CookiePolicyAttributes, CookiePolicyCreationAttributes>
  implements CookiePolicyAttributes
{
  public id!: string;

  public user_id!: string;

  public acceptance_datetime!: Date;

  public cookie_id!: string[];

  public createdAt!: Date;

  public updatedAt!: Date;
}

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
    cookie_id: {
      type: DataTypes.ARRAY(DataTypes.UUID),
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
    sequelize,
    tableName: 'cookie_policy',
    timestamps: true,
    createdAt: 'createdAt',
    updatedAt: 'updatedAt',
  }
);

CookiePolicy.belongsTo(Cookie, {
  foreignKey: 'cookie_id',
  as: 'cookies',
});

export default CookiePolicy;
