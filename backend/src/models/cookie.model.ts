import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model';

const { DataTypes } = SequelizePkg;

interface CookieAttributes {
  id: string;
  user_id: string;
  acceptance_datetime: Date;
  cookie_policy_version: string;
  policy_id: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface CookieCreationAttributes
  extends Optional<CookieAttributes, 'id'> {}

export class Cookie
  extends BaseModel<CookieAttributes, CookieCreationAttributes>
    implements CookieAttributes
{
  public id!: string;
  public user_id!: string;
  public acceptance_datetime!: Date;
  public cookie_policy_version!: string;
  public policy_id!: string;
  public createdAt!: Date;
  public updatedAt!: Date;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    Cookie.init(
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
        cookie_policy_version: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        policy_id: {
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
        tableName: 'cookie',
        timestamps: true,
        createdAt: 'createdAt',
        updatedAt: 'updatedAt',
      }
    );
  }

  static associate(models: any) {
    Cookie.belongsTo(models.CookiePolicy, { 
        foreignKey: 'policy_id',
        as: 'policy',
    });
  }
}
