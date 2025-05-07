import SequelizePkg from 'sequelize';
import { sequelize } from '../config/db.ts';
import Cookie from './cookie.model.ts';

const { Model, DataTypes } = SequelizePkg;

interface CookiePolicyAttributes {
  id: string;
  user_id: string;
  acceptance_datetime: Date;
  // municipality_id: string;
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

  // public municipality_id!: string;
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
    // cookie_id: {
    //   type: DataTypes.UUID,
    //   allowNull: false,
    // },
    cookie_id: {
      type: DataTypes.ARRAY(DataTypes.UUID), // ARRAY de UUIDs
      allowNull: false,
    },
    // municipality_id: {
    //   type: DataTypes.UUID,
    //   allowNull: false,
    // },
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

// CookiePolicy.belongsTo(Municipality, {
//   foreignKey: 'municipality_id',
//   as: 'municipality',
// })

export default CookiePolicy;
