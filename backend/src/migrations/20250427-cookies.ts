import { DataTypes, QueryInterface, Sequelize } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.sequelize.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
  await context.createTable('cookies', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: Sequelize.literal('uuid_generate_v4()'),
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    content: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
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
  await context.dropTable('cookies');
}
