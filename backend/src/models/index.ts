import { Sequelize } from 'sequelize/types';
import { Municipality } from './municipality.model';
import { DataLayer } from './dataLayer.model';
import { Map } from './map.model';
import { Cookie } from './cookie.model';
import { CookiePolicy } from './cookiePolicy.model';
import { DatalayerScope } from './dataLayerScope.model';
import { DataSource } from './dataSource.model';
import { MapDatalayer } from './mapDatalayer.model';
import { MapPlot } from './mapPlot.model';
import { Plot } from './plot.model';
import { Report } from './report.model';
import { SecurityConfiguration } from './securityConfiguration';
import { SecurityType } from './securityType.model';
import { SourceConfiguration } from './sourceConfiguration.model';
import { SourceType } from './sourceType.model';
import { UserMunicipality } from './userMunicipality.model';

export const models = {
  Cookie,
  CookiePolicy,
  DataLayer,
  DatalayerScope,
  DataSource,
  Map,
  MapDatalayer,
  MapPlot,
  Municipality,
  Plot,
  Report,
  SecurityConfiguration,
  SecurityType,
  SourceConfiguration,
  SourceType,
  UserMunicipality
};

export function initializeModels(sequelize: Sequelize) {
  Object.values(models).forEach((model) => {
    model.initialize(sequelize);
  });
  Object.values(models).forEach((model) => {
    if (model.associate) {
      model.associate?model.associate(models):null;
    }
  });
}

export default models;
