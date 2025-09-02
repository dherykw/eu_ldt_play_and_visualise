import { initializeModels } from '@models/index.js';
import dotenv from 'dotenv';
import pg from 'pg';
import { Dialect, Sequelize } from 'sequelize';
import { initializeUmzug } from './umzug.js';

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
    const dbName = process.env.DB_NAME;
    if (!dbName || !/^\w+$/.test(dbName)) {
      throw new Error('Invalid database name');
    }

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
      await client.query(`CREATE DATABASE ${dbName}`);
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

    await clientNew.end();
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    // eslint-disable-next-line no-console
    console.error(
      `❌ Failed to verify/create database "${process.env.DB_NAME}": ${errorMsg}`
    );
    throw new Error(errorMsg);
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

  const { runMigrations } = initializeUmzug(sequelize);

  try {
    await sequelize.authenticate();
    // eslint-disable-next-line no-console
    console.log('Database Connection has been established successfully.');

    initializeModels(sequelize);
    await runMigrations();
    await sequelize.sync({ force: false });
    // eslint-disable-next-line no-console
    console.log('Models synchronized successfully.');
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    // eslint-disable-next-line no-console
    console.error(`Failed to set up database connection: ${errorMsg}`);
    throw err;
  }
}
