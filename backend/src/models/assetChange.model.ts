import SequelizePkg, { Optional } from 'sequelize';
import { ActionType } from '../types/asset.type';
import { BaseModel } from './base.model';

const { DataTypes } = SequelizePkg;

interface AssetChangeAttributes {
  id: string;
  user_id: string;
  timestap: Date;
  action: ActionType;
  fields?: string[];
  main_asset_id: string;
  created_at: Date;
  updated_at: Date;
  is_deleted: boolean;
  is_hidden: boolean;
}

interface AssetChangeCreationAttributes
  extends Optional<
    AssetChangeAttributes,
    'id' | 'timestap' | 'created_at' | 'updated_at' | 'is_deleted' | 'is_hidden'
  > {}

export class AssetChange extends BaseModel<
  AssetChangeAttributes,
  AssetChangeCreationAttributes
> {
  static initialize(sequelize: SequelizePkg.Sequelize) {
    AssetChange.init(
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
        timestap: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        action: {
          type: DataTypes.ENUM(...Object.values(ActionType)),
          allowNull: false,
        },
        fields: {
          type: DataTypes.ARRAY(DataTypes.STRING),
          allowNull: false,
        },
        main_asset_id: {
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
        tableName: 'assets_changes',
      }
    );
  }

  static associate(models: any) {
    AssetChange.belongsTo(models.Asset, {
      foreignKey: 'main_asset_id',
      targetKey: 'id',
    });
    AssetChange.hasMany(models.AssetField, {
      foreignKey: 'asset_change_id',
      sourceKey: 'id',
    });
  }
}
