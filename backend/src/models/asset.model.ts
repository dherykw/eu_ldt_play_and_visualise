// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 */
import SequelizePkg, { Optional } from 'sequelize';
import { commonAsset } from '../types/models.type.js';
import { AssetChange } from './assetChange.model.js';
import { AssetLineage } from './assetLineage.model.js';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface AssetAttributes {
  id: string;
  name: string;
  type: string;
  owner: string;
  municipality_id?: string | null;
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
        municipality_id: { type: DataTypes.UUID, allowNull: true },
        ...commonAsset,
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
