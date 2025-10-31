// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import pg from 'pg';
import { Sequelize } from 'sequelize';
import { isValidPostgreSQLDatabaseName, setupDB } from '../../../src/config/db';

// Mock external dependencies
vi.mock('dotenv', async (importOriginal) => {
  const actual = await importOriginal<typeof import('dotenv')>();
  return {
    ...actual,
    config: vi.fn(),
  };
});

vi.mock('pg');
vi.mock('sequelize');

vi.mock('@models/index.js', () => ({
  initializeModels: vi.fn(),
}));

vi.mock('../../../src/config/umzug.js', () => ({
  initializeUmzug: vi.fn(() => ({
    runMigrations: vi.fn(() => Promise.resolve()),
  })),
}));

describe('isValidPostgreSQLDatabaseName', () => {
  it('should return true for valid PostgreSQL database names', () => {
    expect(isValidPostgreSQLDatabaseName('my_database')).toBe(true);
    expect(isValidPostgreSQLDatabaseName('database123')).toBe(true);
    expect(isValidPostgreSQLDatabaseName('_another_db')).toBe(true);
    expect(isValidPostgreSQLDatabaseName('db_with_$_sign')).toBe(true);
    expect(isValidPostgreSQLDatabaseName('a')).toBe(true);
    expect(
      isValidPostgreSQLDatabaseName(
        'a_very_long_database_name_that_is_exactly_sixty_three_characters_long'
      )
    ).toBe(false);
    expect(isValidPostgreSQLDatabaseName('db$name')).toBe(true);
    expect(isValidPostgreSQLDatabaseName('_123_db')).toBe(true);
  });

  it('should return false for empty or too long names', () => {
    expect(isValidPostgreSQLDatabaseName('')).toBe(false);
    expect(
      isValidPostgreSQLDatabaseName(
        'database_name_that_is_too_long_and_exceeds_sixty_three_characters_limit'
      )
    ).toBe(false);
  });

  it('should return false for names starting with a number', () => {
    expect(isValidPostgreSQLDatabaseName('1invalid')).toBe(false);
  });

  it('should return false for names containing invalid characters', () => {
    expect(isValidPostgreSQLDatabaseName('invalid-name')).toBe(false);
    expect(isValidPostgreSQLDatabaseName('invalid name')).toBe(false);
    expect(isValidPostgreSQLDatabaseName('invalid@name')).toBe(false);
    expect(isValidPostgreSQLDatabaseName('db.name')).toBe(false);
    expect(isValidPostgreSQLDatabaseName('db/name')).toBe(false);
    expect(isValidPostgreSQLDatabaseName('db\\name')).toBe(false);
    expect(isValidPostgreSQLDatabaseName('db"name"')).toBe(false);
    expect(isValidPostgreSQLDatabaseName("db'name'")).toBe(false);
  });

  it('should return false for null or undefined input', () => {
    // @ts-ignore
    expect(isValidPostgreSQLDatabaseName(null)).toBe(false);
    // @ts-ignore
    expect(isValidPostgreSQLDatabaseName(undefined)).toBe(false);
  });

  it('should return false for names with leading/trailing spaces or SQL injection patterns', () => {
    // Leading/trailing spaces
    expect(isValidPostgreSQLDatabaseName(' my_database')).toBe(false);
    expect(isValidPostgreSQLDatabaseName('my_database ')).toBe(false);
    expect(isValidPostgreSQLDatabaseName(' my_database ')).toBe(false);

    // SQL Injection attempts (should be false due to invalid characters like spaces, quotes, semicolons, hyphens)
    expect(isValidPostgreSQLDatabaseName("' OR 1=1; --")).toBe(false);
    expect(isValidPostgreSQLDatabaseName('DROP TABLE users;')).toBe(false);
    expect(isValidPostgreSQLDatabaseName('my_db; SELECT * FROM users')).toBe(
      false
    );
    expect(isValidPostgreSQLDatabaseName('db_name_with_comment--')).toBe(false); // Hyphen is invalid
    expect(isValidPostgreSQLDatabaseName('db_name_with_comment/* */')).toBe(
      false
    ); // Slash, asterisk, space are invalid

    // Names with non-ASCII characters
    expect(isValidPostgreSQLDatabaseName('my_dätabäse')).toBe(false);
  });

  it('should return true for names that are PostgreSQL reserved keywords or have multiple allowed special characters', () => {
    // PostgreSQL Reserved Keywords (should be true if they follow naming rules)
    expect(isValidPostgreSQLDatabaseName('user')).toBe(true);
    expect(isValidPostgreSQLDatabaseName('table')).toBe(true);
    expect(isValidPostgreSQLDatabaseName('select')).toBe(true);
    expect(isValidPostgreSQLDatabaseName('schema')).toBe(true);
    expect(isValidPostgreSQLDatabaseName('db___name')).toBe(true);
    expect(
      isValidPostgreSQLDatabaseName('db$name$with_multiple_dollar_signs')
    ).toBe(true);
  });
});

describe('setupDB', () => {
  let mockPgClient: any;
  let mockSequelizeInstance: any;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DB_DIALECT = 'postgres';
    process.env.DB_HOST = 'localhost';
    process.env.DB_USERNAME = 'user';
    process.env.DB_PASSWORD = `password${Date.now()}`;
    process.env.DB_PORT = '5432';
    process.env.DB_NAME = 'test_db';

    (pg.Client as any).mockImplementation(() => {
      const client = {
        connect: vi.fn(() => Promise.resolve()),
        query: vi.fn((sql: string, params?: string[]) => {
          if (sql.includes('SELECT 1 FROM pg_database')) {
            const dbName = params?.[0];
            if (dbName === 'existing_db') {
              return Promise.resolve({ rowCount: 1 });
            }
            return Promise.resolve({ rowCount: 0 });
          }
          return Promise.resolve({ rowCount: 0 });
        }),
        end: vi.fn(() => Promise.resolve()),
      };
      return client;
    });

    // Mock the Sequelize constructor to return a new mock object for each test
    (Sequelize as any).mockImplementation(() => {
      const sequelize = {
        authenticate: vi.fn(() => Promise.resolve()),
        sync: vi.fn(() => Promise.resolve()),
        close: vi.fn(() => Promise.resolve()),
      };
      return sequelize;
    });

    mockPgClient = new pg.Client({});
    mockSequelizeInstance = new Sequelize({ logging: false });
  });

  afterEach(async () => {
    // Ensure client.end() is called for any lingering clients
    if (mockPgClient.end.mock.calls.length > 0) {
      await mockPgClient.end();
    }
    if (mockSequelizeInstance.close.mock.calls.length > 0) {
      await mockSequelizeInstance.close();
    }
  });

  it('should throw an error if DB_NAME is missing', async () => {
    delete process.env.DB_NAME;
    await expect(setupDB()).rejects.toThrow(
      'Invalid database name. Must follow PostgreSQL naming rules: start with letter/underscore, contain only letters, numbers, underscores, and dollar signs, max 63 characters.'
    );
    expect(mockPgClient.connect).not.toHaveBeenCalled();
  });

  it('should throw an error if DB_NAME is an invalid PostgreSQL database name', async () => {
    process.env.DB_NAME = 'invalid-db!';
    await expect(setupDB()).rejects.toThrow(
      'Invalid database name. Must follow PostgreSQL naming rules: start with letter/underscore, contain only letters, numbers, underscores, and dollar signs, max 63 characters.'
    );
    expect(mockPgClient.connect).not.toHaveBeenCalled();
  });
});
