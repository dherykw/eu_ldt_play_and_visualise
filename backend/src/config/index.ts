import { setupDB } from './db.ts';
import '../models/index.ts';

function config(app: any): void {
  setupDB();
}

export default config;
