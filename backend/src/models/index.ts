import { Sequelize } from 'sequelize/types';
import { Dummy } from './dummy.model';

export const models = {
  Dummy,
};

export function initializeModels(sequelize: Sequelize) {
  Object.values(models).forEach((model) => {
    if (typeof model.initialize === 'function') {
      model.initialize(sequelize);
    }
  });
}

export default models;
