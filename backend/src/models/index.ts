import { sequelize } from '../config/db';
import { CookiesPolicy } from './cookies-policy.model';
import { Dummy } from './dummy.model';

export const models = {
  Dummy,
  CookiesPolicy,
};

export function initializeModels() {
  Object.values(models).forEach((model) => {
    if (typeof model.initialize === 'function') {
      model.initialize(sequelize);
    }
  });
}

export default models;
