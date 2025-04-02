import { setupDB } from './db';
import '../models';

function config(): void {
  setupDB();
}

export default config;
