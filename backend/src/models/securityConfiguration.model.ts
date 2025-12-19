// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Victor J. Ruiperez
 *   Luis Aviles
 */
import SequelizePkg, { Optional } from 'sequelize';
import { SecurityType } from '../types/dataSource.types.js';
import { BaseModel } from './base.model.js';

const { DataTypes } = SequelizePkg;

interface SecurityConfigurationAttributes {
  id: string;
  datasource_id: string;
  security_type_id: SecurityType;
  auth_server?: string;
  client_id?: string;
  client_secret?: string;
  headers?: object;
  created_at?: Date;
  updated_at?: Date;
}

interface SecurityConfigurationCreationAttributes
  extends Optional<
    SecurityConfigurationAttributes,
    'id' | 'created_at' | 'updated_at'
  > {}

export class SecurityConfiguration
  extends BaseModel<
    SecurityConfigurationAttributes,
    SecurityConfigurationCreationAttributes
  >
  implements SecurityConfigurationAttributes
{
  declare id: string;

  declare datasource_id: string;

  declare security_type_id: SecurityType;

  declare auth_server: string;

  declare client_id: string;

  declare client_secret: string;

  declare headers?: object;

  static initialize(sequelize: SequelizePkg.Sequelize) {
    SecurityConfiguration.init(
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
        security_type_id: {
          type: DataTypes.ENUM(...Object.values(SecurityType)),
          allowNull: false,
        },
        auth_server: {
          type: DataTypes.STRING,
          allowNull: true,
        },
        client_id: {
          type: DataTypes.STRING,
          allowNull: true,
        },
        client_secret: {
          type: DataTypes.STRING,
          allowNull: true,
        },
        headers: {
          type: DataTypes.JSONB,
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
        tableName: 'security_configuration',
        timestamps: true,
        underscored: false,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      }
    );
  }

  static associate(models: any) {
    SecurityConfiguration.belongsTo(models.DataSource, {
      foreignKey: 'datasource_id',
      as: 'datasource',
    });
  }
}
