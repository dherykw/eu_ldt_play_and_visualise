// SPDX-License-Identifier: EUPL-1.2
import { DataTypes, type QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.sequelize.transaction(async (transaction) => {
    await context.addColumn('assets', 'municipality_id', {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: 'municipality', key: 'id' },
      onDelete: 'SET NULL',
    }, { transaction });
    await context.sequelize.query(`
      UPDATE assets a SET municipality_id = membership.municipality_id
      FROM user_municipality membership
      WHERE a.type IN ('DataSource', 'DataLayer') AND a.owner = membership.user_id::text
      AND NOT EXISTS (SELECT 1 FROM user_municipality other
        WHERE other.user_id = membership.user_id AND other.municipality_id <> membership.municipality_id)
    `, { transaction });
    await context.addIndex('assets', ['municipality_id', 'type'], { transaction });
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.removeColumn('assets', 'municipality_id');
}
