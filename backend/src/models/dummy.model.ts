import { Optional } from "sequelize";

import SequelizePkg from "sequelize";

const { Model, DataTypes } = SequelizePkg;

import { sequelize } from "../config/db";

interface DummyAttributes {
  id: string;
  name: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// Opcional, ya que `id`, `createdAt` y `updatedAt` se generan automáticamente
interface DummyCreationAttributes extends Optional<DummyAttributes, "id" | "createdAt" | "updatedAt"> {}

export class Dummy extends Model<DummyAttributes, DummyCreationAttributes> implements DummyAttributes {
  public id!: string;
  public name!: string;
  public createdAt!: Date;
  public updatedAt!: Date;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    Dummy.init(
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
        tableName: "dummy",
        timestamps: true, // Habilita createdAt y updatedAt
      }
    );
  }
}

Dummy.initialize(sequelize);