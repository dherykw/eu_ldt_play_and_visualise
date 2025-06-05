import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface CookieAttributes {
  id: string;
  name: string;
  content: string;
  createdAt?: Date;
  deletedAt?: Date;
}

interface CookieCreationAttributes
  extends Optional<CookieAttributes, 'id' | 'createdAt' | 'deletedAt'> {}

export class Cookie
  extends BaseModel<CookieAttributes, CookieCreationAttributes>
  implements CookieAttributes
{
  public id!: string;
  public name!: string;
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
        name: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        content: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        createdAt: {
          type: DataTypes.DATE,
          defaultValue: DataTypes.NOW,
        },
        deletedAt: {
          type: DataTypes.DATE,
          allowNull: true,
        },
      },
      {
        sequelize,
        tableName: 'cookies',
        timestamps: true,
        createdAt: 'createdAt',
        updatedAt: false,
        deletedAt: 'deletedAt',
        paranoid: true,
      }
    );
  }


  static associate(models: any) {
    // Add associations here if needed
  }
}

export default Cookie;
