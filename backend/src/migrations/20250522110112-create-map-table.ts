// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataTypes, QueryInterface, Sequelize } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.createTable('map', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: Sequelize.literal('uuid_generate_v4()'),
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    owner_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    scope_type: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    configuration: {
      type: DataTypes.JSONB,
      allowNull: false,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  });

  await context.sequelize.query(`
    INSERT INTO cookies (id, name, content, "createdAt")
    SELECT uuid_generate_v4(), 'Essential',
      'These cookies are necessary for the webapp to function and cannot be disabled. They enable security, accessibility, and essential features.',
      now()
    WHERE NOT EXISTS (
      SELECT 1 FROM cookies WHERE name = 'Essential'
    );

    INSERT INTO cookies (id, name, content, "createdAt")
    SELECT uuid_generate_v4(), 'Functional',
      'These cookies enable enhanced functionality and personalization, such as remembering your settings and preferences.',
      now()
    WHERE NOT EXISTS (
      SELECT 1 FROM cookies WHERE name = 'Functional'
    );
  `);
}

export async function down({ context }: { context: QueryInterface }) {
  await context.dropTable('map');
}
