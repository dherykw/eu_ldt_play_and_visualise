// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Victor J. Ruiperez
 *   Victor Joaquin Ruiperez Oya
 */
import { initializeModels } from '@models/index.js';
import dotenv from 'dotenv';
import pg from 'pg';
import { Dialect, Sequelize } from 'sequelize';
import { initializeUmzug } from './umzug.js';

dotenv.config();

export function isValidPostgreSQLDatabaseName(name: string): boolean {
  if (!name || name.length === 0 || name.length > 63) {
    return false;
  }

  if (!/^[a-zA-Z_]/.test(name)) {
    return false;
  }

  if (!/^[a-zA-Z_][a-zA-Z0-9_$]*$/.test(name)) {
    return false;
  }

  return true;
}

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
  const dbName = process.env.DB_NAME;

  const client = new pg.Client({
    user: process.env.DB_USERNAME,
    host: process.env.DB_HOST,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT as unknown as number,
    database: 'postgres',
  });

  // Prevent unhandled error events
  client.on('error', (err) => {
    // eslint-disable-next-line no-console
    console.error(`Database client connection error: ${err.message}`);
  });

  try {
    if (!dbName || !isValidPostgreSQLDatabaseName(dbName)) {
      throw new Error(
        'Invalid database name. Must follow PostgreSQL naming rules: start with letter/underscore, contain only letters, numbers, underscores, and dollar signs, max 63 characters.'
      );
    }

    await client.connect();
    const res = await client.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [dbName]
    );

    if (res.rowCount === 0) {
      // eslint-disable-next-line no-console
      console.log(`The database "${dbName}" does not exist. Creating it...`);
      await client.query(`CREATE DATABASE ${pg.escapeIdentifier(dbName)}`);
      // eslint-disable-next-line no-console
      console.log(`Database "${dbName}" created successfully.`);
    } else {
      // eslint-disable-next-line no-console
      console.log(`The database "${dbName}" already exists.`);
    }

    const clientNew = new pg.Client({
      user: process.env.DB_USERNAME,
      host: process.env.DB_HOST,
      password: process.env.DB_PASSWORD,
      port: process.env.DB_PORT as unknown as number,
      database: process.env.DB_NAME,
    });

    // Prevent unhandled error events
    clientNew.on('error', (err) => {
      const errorMsg = err instanceof Error ? err.message : String(err);
      // eslint-disable-next-line no-console
      console.error(`Database client connection error: ${errorMsg}`);
    });

    await clientNew.connect();
    await clientNew.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);

    await clientNew.end();
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    // eslint-disable-next-line no-console
    console.error(
      `❌ Failed to verify/create database "${dbName}": ${errorMsg}`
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
