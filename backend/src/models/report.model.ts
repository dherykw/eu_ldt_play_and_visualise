// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Victor J. Ruiperez
 *   Víctor Joaquín Ruipérez Oya
 */
import SequelizePkg, { Optional } from 'sequelize';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface ReportAttributes {
  id: string;
  name: string;
  map_id: string;
  content: string;
  owner_id: string;
  configuration: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface ReportCreationAttributes extends Optional<ReportAttributes, 'id'> {}

export class Report extends BaseModel<
  ReportAttributes,
  ReportCreationAttributes
> {
  static initialize(sequelize: SequelizePkg.Sequelize) {
    Report.init(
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
        map_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        content: {
          type: DataTypes.JSONB,
          allowNull: false,
        },
        owner_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        configuration: {
          type: DataTypes.JSONB,
          allowNull: false,
        },
        createdAt: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        updatedAt: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
      },
      {
        sequelize,
        tableName: 'report',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    Report.belongsTo(models.Map, {
      foreignKey: 'map_id',
      as: 'map',
    });
    Report.belongsTo(models.UserMunicipality, {
      foreignKey: 'owner_id',
      targetKey: 'user_id',
    });
  }
}
