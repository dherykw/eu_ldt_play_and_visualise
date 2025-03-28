import { SequelizeStorage, Umzug } from 'umzug';
import { sequelize } from './db.ts';

export const umzug = new Umzug({
  migrations: {
    glob: 'migrations/*.ts',
  },
  context: sequelize,
  storage: new SequelizeStorage({ sequelize }),
  logger: console,
});

export const runMigrations = async () => {
  await umzug.up();
  console.log('Migrations executed successfully');
};

export const downMigration = async () => {
  await umzug.down();
  console.log('Last migration reverted successfully');
};
