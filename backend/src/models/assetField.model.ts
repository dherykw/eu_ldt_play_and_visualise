// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 */
import SequelizePkg, { Optional } from 'sequelize';
import { commonsFields } from '../types/models.type.js';
import { BaseModel } from './base.model.js';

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
          type: DataTypes.TEXT,
          allowNull: false,
        },
        asset_change_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        ...commonsFields,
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
