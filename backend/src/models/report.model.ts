// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 *   Victor J. Ruiperez
 *   Víctor Joaquín Ruipérez Oya
 */
import SequelizePkg, { Optional } from 'sequelize';
import { MapScope } from '../types/map.types.js';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

export interface ReportAttributes {
  id: string;
  name: string;
  description: string;
  map_id: string;
  owner_id: string;
  scope: MapScope;
  layers: string[] | null;
  plots: string[] | null;
  frecuency: string;
  next_run: Date | null;
  restricted_read?: string[];
  restricted_write?: string[];
  created_at?: Date;
  updated_at?: Date;
}

export interface ReportCreationAttributes
  extends Optional<
    ReportAttributes,
    'id' | 'layers' | 'plots' | 'created_at' | 'updated_at'
  > {}

export class Report extends BaseModel<
  ReportAttributes,
  ReportCreationAttributes
> {
  declare id: string;
  declare name: string;
  declare description: string;
  declare map_id: string;
  declare owner_id: string;
  declare scope: MapScope;
  declare layers: string[] | null;
  declare plots: string[] | null;
  declare frecuency: string;
  declare next_run: Date | null;
  declare restricted_read?: string[];
  declare restricted_write?: string[];
  declare created_at: Date;
  declare updated_at: Date;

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
        description: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        map_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        owner_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        scope: {
          type: DataTypes.ENUM('PRIVATE', 'RESTRICTED', 'PUBLIC'),
          allowNull: false,
        },
        layers: {
          type: DataTypes.JSONB,
          allowNull: true,
          defaultValue: [],
        },
        plots: {
          type: DataTypes.JSONB,
          allowNull: true,
          defaultValue: [],
        },
        frecuency: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        next_run: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        restricted_read: {
          type: DataTypes.ARRAY(DataTypes.STRING),
          allowNull: true,
        },
        restricted_write: {
          type: DataTypes.ARRAY(DataTypes.STRING),
          allowNull: true,
        },
        created_at: {
          type: DataTypes.DATE,
          field: 'created_at',
        },
        updated_at: {
          type: DataTypes.DATE,
          field: 'updated_at',
        },
      },
      {
        sequelize,
        tableName: 'report',
        timestamps: true,
        underscored: false,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
          {
            unique: true,
            fields: ['name', 'map_id'],
          },
        ],
      }
    );
  }

  static associate(models: any) {
    Report.belongsTo(models.Map, { foreignKey: 'map_id', as: 'map' });
    Report.belongsTo(models.UserMunicipality, {
      foreignKey: 'owner_id',
      targetKey: 'user_id',
    });
    Report.hasMany(models.Instance, {
      foreignKey: 'report_id',
      as: 'instances',
    });
  }
}
