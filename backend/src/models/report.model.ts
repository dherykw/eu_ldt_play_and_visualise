import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface ReportAttributes {
  id: string;
  name: string;
  map_id: string;
  content: string;
  owner_id: string;
  configuration: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface ReportCreationAttributes extends Optional<ReportAttributes, 'id'> {}

export class Report
  extends BaseModel<ReportAttributes, ReportCreationAttributes>
  implements ReportAttributes
{
  public id!: string;

  public name!: string;

  public map_id!: string;

  public content!: string;

  public owner_id!: string;

  public configuration!: string;

  public createdAt!: Date;

  public updatedAt!: Date;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    Report.init(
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
        map_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        content: {
          type: DataTypes.JSONB,
          allowNull: false,
        },
        owner_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        configuration: {
          type: DataTypes.JSONB,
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
        tableName: 'report',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    Report.belongsTo(models.Map, {
      foreignKey: 'map_id',
      as: 'map',
    });
    Report.belongsTo(models.UserMunicipality, {
      foreignKey: 'owner_id',
      targetKey: 'user_id',
    });
  }
}
