import { setupDB } from './db';
import '../models/index';

function config(): void {
  setupDB();
}

export default config;
