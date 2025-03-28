import { Dummy } from './dummy.model.ts';
import { sequelize } from '../config/db.ts';

export const models = {
  Dummy,
};

export function initializeModels() {
  Object.values(models).forEach((model) => {
    if (typeof model.initialize === 'function') {
      model.initialize(sequelize);
    }
  });
}

export default models;
