// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 */
import SequelizePkg, { Optional } from 'sequelize';
import { RelationType } from '../types/asset.type.js';
import { commonLineageChange, commonsFields } from '../types/models.type.js';
import { BaseModel } from './base.model.js';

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
        relation: {
          type: DataTypes.ENUM(...Object.values(RelationType)),
          allowNull: false,
        },
        ...commonLineageChange,
        ...commonsFields,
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
