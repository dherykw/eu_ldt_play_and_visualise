import { setupDB } from './db.ts';
import "../models/";

function config(app: any): void {
  setupDB();
}

export default config;
