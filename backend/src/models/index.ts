import { Sequelize } from 'sequelize/types';
import Cookie from './cookie.model';
import { CookiePolicy } from './cookiePolicy.model';
import { DataLayer } from './dataLayer.model';
import { DatalayerScope } from './dataLayerScope.model';
import { DataSource } from './dataSource.model';
import { Municipality } from './municipality.model';
import { Plot } from './plot.model';
import { Map } from './map.model';
import { Report } from './report.model';
import { UserMunicipality } from './userMunicipality.model';

export const models = {
  Cookie,
  CookiePolicy,
  Municipality,
  DataSource,
  UserMunicipality,
  DatalayerScope,
  DataLayer,
  Map,
  Plot,
  Report,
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
