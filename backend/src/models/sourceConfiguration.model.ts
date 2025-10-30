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
import { SourceType } from '../types/dataSource.types.js';

const { DataTypes } = SequelizePkg;

interface SourceConfigurationAttributes {
  id: string;
  datasource_id: string;
  source_type_id: SourceType;
  url: string;
  headers?: object;
}

interface SourceConfigurationCreationAttributes
  extends Optional<SourceConfigurationAttributes, 'id'> {}

export class SourceConfiguration
  extends BaseModel<
    SourceConfigurationAttributes,
    SourceConfigurationCreationAttributes
  >
  implements SourceConfigurationAttributes
{
  declare id: string;

  declare datasource_id: string;

  declare source_type_id: SourceType;

  declare url: string;

  declare headers?: object;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    SourceConfiguration.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        datasource_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        source_type_id: {
          type: DataTypes.ENUM(...Object.values(SourceType)),
          allowNull: false,
        },
        url: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        headers: {
          type: DataTypes.JSONB,
          allowNull: true,
        },
      },
      {
        sequelize,
        tableName: 'source_configuration',
        timestamps: false,
      }
    );
  }

  static associate(models: any) {
    SourceConfiguration.belongsTo(models.DataSource, {
      foreignKey: 'datasource_id',
      targetKey: 'id',
    });
  }
}
