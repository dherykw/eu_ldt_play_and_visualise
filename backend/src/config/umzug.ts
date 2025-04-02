import { Umzug, SequelizeStorage } from 'umzug';
import { sequelize } from './db';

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
};

export const downMigration = async () => {
  await umzug.down();
};

runMigrations();
