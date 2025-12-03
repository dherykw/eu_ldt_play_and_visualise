// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface InstanceAttributes {
  id: string;
  created_at: Date;
  report_id: string;
}

interface InstanceCreationAttributes
  extends Optional<InstanceAttributes, 'id' | 'created_at'> {}

export class Instance extends BaseModel<
  InstanceAttributes,
  InstanceCreationAttributes
> {
  declare id: string;

  declare created_at: Date;

  declare report_id: string;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    Instance.init(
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
        report_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
      },
      {
        sequelize,
        tableName: 'instance',
        timestamps: false,
        indexes: [
          {
            fields: ['report_id'],
          },
          {
            fields: ['created_at'],
          },
        ],
      }
    );
  }

  static associate(models: any) {
    Instance.belongsTo(models.Report, {
      foreignKey: 'report_id',
      as: 'report',
    });
    Instance.hasOne(models.Document, {
      foreignKey: 'instance_id',
      as: 'document',
    });
  }
}

export default Instance;
