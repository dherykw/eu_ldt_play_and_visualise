import { Umzug, SequelizeStorage } from "umzug";
import { sequelize } from "./db"; // Asegúrate de importar tu instancia de Sequelize

export const umzug = new Umzug({
  migrations: {
    glob: "migrations/*.ts", // Usa *.js si tu proyecto es en JavaScript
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

// Si quieres ejecutar las migraciones al iniciar la app, descomenta la siguiente línea:
// runMigrations();
