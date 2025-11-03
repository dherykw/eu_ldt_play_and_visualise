// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 */
import SequelizePkg, { Optional } from 'sequelize';
import { ActionType } from '../types/asset.type.js';
import { commonLineageChange, commonsFields } from '../types/models.type.js';
import { BaseModel } from './base.model.js';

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
  > {
  fields?: string[];
}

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
        action: {
          type: DataTypes.ENUM(...Object.values(ActionType)),
          allowNull: false,
        },
        ...commonLineageChange,
        ...commonsFields,
      },
      {
        sequelize,
        tableName: 'assets_changes',
        timestamps: false,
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
