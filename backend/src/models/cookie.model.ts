import SequelizePkg from 'sequelize';
import { sequelize } from '../config/db.ts';

const { Model, DataTypes } = SequelizePkg;

interface CookieAttributes {
  id: string;
  name: string;
  content: string;
  createdAt?: Date;
  deletedAt?: Date;
}

interface CookieCreationAttributes
  extends SequelizePkg.Optional<
    CookieAttributes,
    'id' | 'createdAt' | 'deletedAt'
  > {}

export class Cookie
  extends Model<CookieAttributes, CookieCreationAttributes>
  implements CookieAttributes
{
  public id!: string;

  public name!: string;

  public content!: string;

  public createdAt!: Date;

  public deletedAt!: Date;
}

// Inicialización directa sin método estático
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

// Exporta el modelo ya inicializado
export default Cookie;
