// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Victor J. Ruiperez
 *   Víctor Joaquín Ruipérez Oya
 *   Elena Mengual Mesa
 */
import { Sequelize } from 'sequelize';
import { SequelizeStorage, Umzug } from 'umzug';

export function initializeUmzug(sequelize: Sequelize) {
  const migrationsPath = 'dist/migrations/*.js';

  const umzug = new Umzug({
    migrations: {
      glob: migrationsPath,
    },
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger: undefined,
  });

  return {
    umzug,
    runMigrations: async () => {
      try {
        await umzug.up();
        // eslint-disable-next-line no-console
        console.log('✅ Migrations executed successfully');
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown migration error';
        // eslint-disable-next-line no-console
        console.error('❌ Error executing migrations:', errorMessage);
        throw new Error(`Migration failed: ${errorMessage}`);
      }
    },
    downMigration: async () => {
      try {
        await umzug.down();
        // eslint-disable-next-line no-console
        console.log('⏪ Last migration reverted successfully');
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('❌ Error reverting migrations:', error);
        throw error;
      }
    },
  };
}
