import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model';
import { AssetLineage } from './assetLineage.model';
import { AssetChange } from './assetChange.model';

const { DataTypes } = SequelizePkg;

interface AssetAttributes {
  id: string;
  name: string;
  type: string;
  owner: string;
  data_id: string;
  created_at: Date;
  last_modified: Date;
  deleted: boolean;
  is_hidden: boolean;
  lineage?: AssetLineage[];
  changes?: AssetChange[];
}

interface AssetCreationAttributes
  extends Optional<
    AssetAttributes,
    'id' | 'created_at' | 'last_modified' | 'deleted' | 'is_hidden'
  > {
  lineage?: AssetLineage[];
  changes?: AssetChange[];
}

export class Asset extends BaseModel<AssetAttributes, AssetCreationAttributes> {
  last_modified!: () => number;

  deleted: boolean = false;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    Asset.init(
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
        type: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        owner: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        data_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        last_modified: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        deleted: {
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
        tableName: 'assets',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    Asset.hasMany(models.AssetChange, {
      foreignKey: 'main_asset_id',
      sourceKey: 'id',
    });
    Asset.hasMany(models.AssetLineage, {
      foreignKey: 'main_asset_id',
      sourceKey: 'id',
    });
  }
}
