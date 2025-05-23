import { Dialect, Sequelize } from 'sequelize';
import dotenv from 'dotenv';
import pg from 'pg';
import { initializeModels } from '@models/index';
import { initializeUmzug } from './umzug';

dotenv.config();

// eslint-disable-next-line import/no-mutable-exports
export let sequelize = new Sequelize({
  dialect: process.env.DB_DIALECT as Dialect,
  host: process.env.DB_HOST,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT as unknown as number,
  database: process.env.DB_NAME,
  logging: false,
});

async function ensureDatabaseExists() {
  const client = new pg.Client({
    user: process.env.DB_USERNAME,
    host: process.env.DB_HOST,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT as unknown as number,
    database: 'postgres',
  });

  try {
    await client.connect();
    const res = await client.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [process.env.DB_NAME]
    );

    if (res.rowCount === 0) {
      // eslint-disable-next-line no-console
      console.log(
        `The database "${process.env.DB_NAME}" does not exist. Creating it...`
      );
      await client.query(`CREATE DATABASE ${process.env.DB_NAME}`);
      // eslint-disable-next-line no-console
      console.log(`Database "${process.env.DB_NAME}" created successfully.`);
    } else {
      // eslint-disable-next-line no-console
      console.log(`The database "${process.env.DB_NAME}" already exists.`);
    }

    const clientNew = new pg.Client({
      user: process.env.DB_USERNAME,
      host: process.env.DB_HOST,
      password: process.env.DB_PASSWORD,
      port: process.env.DB_PORT as unknown as number,
      database: process.env.DB_NAME,
    });
    await clientNew.connect();
    await clientNew.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);
    // eslint-disable-next-line no-console
    console.log('UUID extension created successfully.');
    await clientNew.end();
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Error while verifying/creating the database:', error);
  } finally {
    await client.end();
  }
}

export async function setupDB(): Promise<void> {
  await ensureDatabaseExists();

  sequelize = new Sequelize({
    dialect: process.env.DB_DIALECT as Dialect,
    host: process.env.DB_HOST,
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT as unknown as number,
    database: process.env.DB_NAME,
    logging: false,
  });

  initializeModels(sequelize);

  const { runMigrations } = initializeUmzug(sequelize);

  await sequelize
    .authenticate()
    .then(async () => {
      // eslint-disable-next-line no-console
      console.log('Database Connection has been established successfully.');
      await runMigrations();

      await sequelize
        .sync({ force: false })
        .then(() => {})
        .catch((err: any) => {
          return err;
        });
    })
    .catch((err: any) => {
      return err;
    });
}
