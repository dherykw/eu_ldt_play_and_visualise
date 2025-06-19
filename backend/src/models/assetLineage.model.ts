import SequelizePkg, { Optional } from 'sequelize';
import { RelationType } from '../types/asset.type';
import { BaseModel } from './base.model';

const { DataTypes } = SequelizePkg;

interface AssetLineageAttributes {
  id: string;
  asset_id: string;
  timestap: Date;
  relation: RelationType;
  main_asset_id: string;
  created_at: Date;
  updated_at: Date;
  is_deleted: boolean;
  is_hidden: boolean;
}

interface AssetLineageCreationAttributes
  extends Optional<
    AssetLineageAttributes,
    'id' | 'timestap' | 'created_at' | 'updated_at' | 'is_deleted' | 'is_hidden'
  > {}

export class AssetLineage extends BaseModel<
  AssetLineageAttributes,
  AssetLineageCreationAttributes
> {
  static initialize(sequelize: SequelizePkg.Sequelize) {
    AssetLineage.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        asset_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        timestap: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        relation: {
          type: DataTypes.ENUM(...Object.values(RelationType)),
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
        tableName: 'assets_lineages',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    AssetLineage.belongsTo(models.Asset, {
      foreignKey: 'main_asset_id',
      targetKey: 'id',
    });
  }
}
