import { setupDB } from './db.ts';
import '../models/index.ts';

function config(): void {
  setupDB();
}

export default config;
