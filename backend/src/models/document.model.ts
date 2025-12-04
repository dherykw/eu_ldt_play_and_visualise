// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface DocumentAttributes {
  id: string;
  created_at: Date;
  content: Buffer;
  instance_id: string;
}

interface DocumentCreationAttributes
  extends Optional<DocumentAttributes, 'id' | 'created_at'> {}

export class Document extends BaseModel<
  DocumentAttributes,
  DocumentCreationAttributes
> {
  declare id: string;

  declare created_at: Date;

  declare content: Buffer;

  declare instance_id: string;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    Document.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        content: {
          type: DataTypes.BLOB,
          allowNull: false,
        },
        instance_id: {
          type: DataTypes.UUID,
          allowNull: false,
          unique: true,
        },
      },
      {
        sequelize,
        tableName: 'document',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    Document.belongsTo(models.Instance, {
      foreignKey: 'instance_id',
      as: 'instance',
    });
  }
}

export default Document;
