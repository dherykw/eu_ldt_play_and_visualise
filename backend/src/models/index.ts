import { Sequelize } from 'sequelize/types';
import { DataLayer } from './dataLayer.model';
import { DatalayerScope } from './dataLayerScope.model';
import { DataSource } from './dataSource.model';
import { Map } from './map.model';
import { MapDatalayer } from './mapDatalayer.model';
import { MapPlot } from './mapPlot.model';
import { Municipality } from './municipality.model';
import { Plot } from './plot.model';
import { Report } from './report.model';
import { SecurityConfiguration } from './securityConfiguration.model';
import { SourceConfiguration } from './sourceConfiguration.model';
import { UserMunicipality } from './userMunicipality.model';

export const models = {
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
  SourceConfiguration,
  UserMunicipality,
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
