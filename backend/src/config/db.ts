import { Dialect, Sequelize } from 'sequelize';
import dotenv from 'dotenv';

dotenv.config();

export const sequelize = new Sequelize({
  dialect: process.env.DB_DIALECT as Dialect,
  host: process.env.DB_HOST,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
});

export async function setupDB(): Promise<void> {
  await sequelize
    .authenticate()
    .then(async () => {
      console.log('Database Connection has been established successfully.');

      await sequelize
        .sync({ force: false })
        .then(() => {
          console.log('All models were synchronized successfully.');
        })
        .catch((err) => {
          console.error('Unable to synchronize models:', err);
        });
    })
    .catch((err) => {
      console.error('Unable to connect to the database:', err);
    });
}
