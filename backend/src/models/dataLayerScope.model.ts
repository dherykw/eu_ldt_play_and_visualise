import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface DatalayerScopeAttributes {
  id: string;
  scope_type: string;
  municipality_id: string;
}

interface DatalayerScopeCreationAttributes
  extends Optional<DatalayerScopeAttributes, 'id'> {}

export class DatalayerScope
  extends BaseModel<DatalayerScopeAttributes, DatalayerScopeCreationAttributes>
  implements DatalayerScopeAttributes
{
  public id!: string;

  public scope_type!: string;

  public municipality_id!: string;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    DatalayerScope.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        scope_type: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        municipality_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
      },
      {
        sequelize,
        tableName: 'datalayer_scope',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    DatalayerScope.hasMany(models.DataLayer, {
      foreignKey: 'scope_id',
      sourceKey: 'id',
    });
    DatalayerScope.belongsTo(models.Municipality, {
      foreignKey: 'municipality_id',
      targetKey: 'id',
      as: 'municipality',
    });
  }
}
