import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model';

const { DataTypes } = SequelizePkg;

interface AssetFieldAttributes {
  id: string;
  name: string;
  asset_change_id: string;
  created_at: Date;
  updated_at: Date;
  is_deleted: boolean;
  is_hidden: boolean;
}

interface AssetFieldCreationAttributes
  extends Optional<
    AssetFieldAttributes,
    'id' | 'created_at' | 'updated_at' | 'is_deleted' | 'is_hidden'
  > {}

export class AssetField extends BaseModel<
  AssetFieldAttributes,
  AssetFieldCreationAttributes
> {
  static initialize(sequelize: SequelizePkg.Sequelize) {
    AssetField.init(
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
        asset_change_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        updated_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        is_deleted: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
        },
        is_hidden: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
        },
      },
      {
        sequelize,
        tableName: 'assets_fields',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    AssetField.belongsTo(models.AssetChange, {
      foreignKey: 'asset_change_id',
      targetKey: 'id',
    });
  }
}
