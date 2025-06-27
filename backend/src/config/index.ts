import { setupDB } from './db.js';

function config(): Promise<void> {
  return setupDB();
}

export default config;
