import { Umzug, SequelizeStorage } from "umzug";
import { sequelize } from "./db";

export const umzug = new Umzug({
  migrations: {
    glob: "migrations/*.ts",
  },
  context: sequelize,
  storage: new SequelizeStorage({ sequelize }),
  logger: console,
});

// Función para ejecutar las migraciones pendientes
export const runMigrations = async () => {
  await umzug.up();
  console.log("Migrations executed successfully");
};

// Función para revertir la última migración
export const downMigration = async () => {
  await umzug.down();
  console.log("Last migration reverted successfully");
};