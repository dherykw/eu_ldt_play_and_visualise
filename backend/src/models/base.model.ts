// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Víctor Joaquín Ruipérez Oya
 */
import SequelizePkg, { Sequelize } from 'sequelize';

const { Model } = SequelizePkg;

export abstract class BaseModel<
  TAttributes extends {},
  TCreationAttributes extends {},
> extends Model<TAttributes, TCreationAttributes> {
  static initialize?(sequelize: Sequelize): void;

  static associate?(models: Record<string, typeof BaseModel<any, any>>): void;
}
