// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
/** @type {import('sequelize-cli').Migration} */
import { QueryInterface } from 'sequelize';

export async function up({
  context: queryInterface,
}: {
  context: QueryInterface;
}) {
  const functionSQL = `
    CREATE OR REPLACE FUNCTION new_notification()
      RETURNS TRIGGER AS $$
    BEGIN
      PERFORM pg_notify(
        'new_notification',
        row_to_json(NEW)::text
      );
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `;

  const triggerSQL = `
    CREATE TRIGGER trigger_new_notification
      AFTER INSERT ON "notifications"
      FOR EACH ROW
      EXECUTE FUNCTION new_notification();
  `;

  await queryInterface.sequelize.query(functionSQL);
  await queryInterface.sequelize.query(triggerSQL);
}

export async function down({
  context: queryInterface,
}: {
  context: QueryInterface;
}) {
  const triggerSQL = `
    DROP TRIGGER IF EXISTS trigger_new_notification ON "notifications";
  `;

  const functionSQL = `
    DROP FUNCTION IF EXISTS new_notification();
  `;

  await queryInterface.sequelize.query(triggerSQL);
  await queryInterface.sequelize.query(functionSQL);
}
