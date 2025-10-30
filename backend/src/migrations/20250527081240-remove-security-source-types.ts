// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Victor J. Ruiperez
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { DataTypes, QueryInterface } from 'sequelize';
import { SecurityType, SourceType } from '../types/dataSource.types.js';

export const up = async ({ context }: { context: QueryInterface }) => {
  await context.removeConstraint(
    'security_configuration',
    'security_configuration_security_type_fk'
  );
  await context.removeConstraint(
    'source_configuration',
    'source_configuration_source_type_fk'
  );

  // Delete security and source tables
  await context.dropTable('security_type');
  await context.dropTable('source_type');

  const securityValues = Object.values(SecurityType)
    .map((v) => `'${v}'`)
    .join(', ');
  const sourceValues = Object.values(SourceType)
    .map((v) => `'${v}'`)
    .join(', ');

  const createEnumSecuritySql = `
    CREATE TYPE "enum_security_type" AS ENUM(
      ${securityValues}
    );
  `.trim();

  const createEnumSourceSql = `
    CREATE TYPE "enum_source_type" AS ENUM(
      ${sourceValues}
    );
  `.trim();

  // Create PostgreSQL enum types
  await context.sequelize.query(createEnumSecuritySql);
  await context.sequelize.query(createEnumSourceSql);
};

export const down = async ({ context }: { context: QueryInterface }) => {
  // Revert: drop enum types y recrear tablas
  await context.sequelize.query(`DROP TYPE IF EXISTS "enum_source_type";`);
  await context.sequelize.query(`DROP TYPE IF EXISTS "enum_security_type";`);

  await context.createTable('security_type', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    name: { type: DataTypes.STRING, allowNull: false },
  });

  await context.createTable('source_type', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    name: { type: DataTypes.STRING, allowNull: false },
  });

  await context.addConstraint('security_configuration', {
    fields: ['security_type_id'],
    type: 'foreign key',
    name: 'security_configuration_security_type_fk',
    references: {
      table: 'security_type',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
  await context.addConstraint('source_configuration', {
    fields: ['source_type_id'],
    type: 'foreign key',
    name: 'source_configuration_source_type_fk',
    references: {
      table: 'source_type',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
};
