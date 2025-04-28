import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model';

const { DataTypes } = SequelizePkg;

interface CookieAttributes {
  id: string;
  content: string;
  createdAt?: Date;
  deletedAt?: Date;
}

interface CookieCreationAttributes
  extends Optional<CookieAttributes, 'id'> {}

export class Cookie
  extends BaseModel<CookieAttributes, CookieCreationAttributes>
  implements CookieAttributes
{
  public id!: string;

  public content!: string;

  public createdAt!: Date;

  public deletedAt!: Date;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    Cookie.init(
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
    Cookie.hasMany(models.Cookie, {
      foreignKey: 'cookie_id',
      as: 'policies',
    });
  }
}
