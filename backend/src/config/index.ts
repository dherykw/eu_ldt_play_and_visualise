import { setupDB } from './db.ts';

function config(app: any): void {
  setupDB();
}

export default config;
