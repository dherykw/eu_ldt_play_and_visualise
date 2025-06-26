// umzug.ts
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
    logger: console,
  });

  return {
    umzug,
    runMigrations: async () => {
      try {
        await umzug.up();
        // eslint-disable-next-line no-console
        console.log('✅ Migrations executed successfully');
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('❌ Error executing migrations:', error);
        throw error;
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
