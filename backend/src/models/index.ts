// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 *   Victor J. Ruiperez
 *   Víctor Joaquín Ruipérez Oya
 *   Elena Mengual Mesa
 */
import { Sequelize } from 'sequelize/types';
import Cookie from './cookie.model.js';
import { CookiePolicy } from './cookiePolicy.model.js';
import { DataLayer } from './dataLayer.model.js';
import { DataSource } from './dataSource.model.js';
import { Municipality } from './municipality.model.js';
import { Plot } from './plot.model.js';
import { Map } from './map.model.js';
import { Report } from './report.model.js';
import { UserMunicipality } from './userMunicipality.model.js';
import { SecurityConfiguration } from './securityConfiguration.model.js';
import { MapDatalayer } from './mapDatalayer.model.js';
import { MapPlot } from './mapPlot.model.js';
import { SourceConfiguration } from './sourceConfiguration.model.js';
import { Asset } from './asset.model.js';
import { AssetChange } from './assetChange.model.js';
import { AssetLineage } from './assetLineage.model.js';
import { AssetField } from './assetField.model.js';
import { Document } from './document.model.js';
import { Instance } from './instance.model.js';

export const models = {
  Asset,
  AssetChange,
  AssetLineage,
  AssetField,
  Cookie,
  CookiePolicy,
  Document,
  Instance,
  Municipality,
  DataSource,
  UserMunicipality,
  Map,
  MapDatalayer,
  MapPlot,
  Plot,
  Report,
  SecurityConfiguration,
  SourceConfiguration,
  DataLayer,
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
