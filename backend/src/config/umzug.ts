// umzug.ts
import { Umzug, SequelizeStorage } from 'umzug';
import { Sequelize } from 'sequelize';

export function initializeUmzug(sequelize: Sequelize) {
  const umzug = new Umzug({
    migrations: {
      glob: 'src/migrations/*.ts',
    },
    context: sequelize,
    storage: new SequelizeStorage({ sequelize }),
    logger: console,
  });

  return {
    umzug,
    runMigrations: async () => {
      await umzug.up();
      // eslint-disable-next-line no-console
      console.log('✅ Migrations executed successfully');
    },
    downMigration: async () => {
      await umzug.down();
      // eslint-disable-next-line no-console
      console.log('⏪ Last migration reverted successfully');
    },
  };
}
