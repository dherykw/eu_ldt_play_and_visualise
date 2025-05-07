import { Sequelize } from 'sequelize/types';
import Cookie from './cookie.model';
import { CookiePolicy } from './cookiePolicy.model';

export const models = {
  // Dummy,
  Cookie,
  CookiePolicy,
};

export function initializeModels(sequelize: Sequelize) {
  Object.values(models).forEach((model) => {
    model.initialize(sequelize);
  });
  Object.values(models).forEach((model) => {
    if (model.associate) {
      model.associate(models);
    }
  });
}

export default models;
