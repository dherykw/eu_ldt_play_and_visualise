// SPDX-License-Identifier: EUPL-1.2
import { sequelize } from '../../backend/dist/config/db.js';
import { Municipality } from '../../backend/dist/models/municipality.model.js';
import { DataSource } from '../../backend/dist/models/dataSource.model.js';
import { SourceConfiguration } from '../../backend/dist/models/sourceConfiguration.model.js';
import { SecurityConfiguration } from '../../backend/dist/models/securityConfiguration.model.js';
import { DataLayer } from '../../backend/dist/models/dataLayer.model.js';
import { Map } from '../../backend/dist/models/map.model.js';
import { Asset } from '../../backend/dist/models/asset.model.js';
import { insertAsset } from '../../backend/dist/services/asset.service.js';
import { ActionType, AssetsType } from '../../backend/dist/types/asset.type.js';
import { MapDatalayer } from '../../backend/dist/models/mapDatalayer.model.js';
import { demoMaps, referencePoint } from './map-demo.mjs';
import { subjects } from './identities.mjs';

export const demoGeoJson = {
  type: 'FeatureCollection',
  features: [{
    type: 'Feature', properties: { name: referencePoint },
    geometry: { type: 'Point', coordinates: [-0.37, 39.48] },
  }],
};
export const demoStyle = {
  version: 8, sources: {},
  layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#f3f5f8' } }],
};

const geoSourceId = 'c909770d-7885-4c43-9052-2bcf1cf10362';
const otherSourceId = 'c909770d-7885-4c43-9052-2bcf1cf10363';
const styleSourceId = '9c9587f2-4c1a-4d7f-9fb5-cbcd2add7da2';
const styleLayerId = 'adc072b8-588e-4482-bfc8-8ee8ccff1ce2';

async function seedAsset({ id, name }, type, transaction, municipalityId, owner = subjects.a) {
  if (await Asset.findByPk(id, { transaction })) return;
  await insertAsset({
    id, name, type, owner, lineage: [],
    change: { user_id: owner, action: ActionType.CREATE },
  }, transaction);
  if (municipalityId) {
    await Asset.update({ municipality_id: municipalityId }, { where: { id }, transaction });
  }
}

export async function seedMaps(origin) {
  if (new URL(origin).hostname !== '127.0.0.1' || process.env.PV_LOCAL_DEV !== '1') {
    throw new Error('Maps seed is available only in the local development profile');
  }

  await sequelize.transaction(async (transaction) => {
    const municipality = await Municipality.findOne({ where: { name: 'Municipio local A' }, transaction });
    const otherMunicipality = await Municipality.findOne({ where: { name: 'Municipio local B' }, transaction });
    if (!municipality || !otherMunicipality) throw new Error('Seed the development municipalities before the maps');

    for (const [id, name, suffix] of [
      [geoSourceId, 'Fuente GeoJSON local', 'reference.geojson'],
      [styleSourceId, 'Estilo del mapa local', 'style.json'],
      [otherSourceId, 'Fuente GeoJSON municipio B', 'reference.geojson'],
    ]) {
      const [dataSource] = await DataSource.findOrCreate({
        where: { id }, defaults: { name, attribution: 'Datos locales de desarrollo' }, transaction,
      });
      await seedAsset(dataSource, AssetsType.DATASOURCE, transaction,
        id === otherSourceId ? otherMunicipality.id : municipality.id,
        id === otherSourceId ? subjects.b : subjects.a);
      const url = `${origin}/__pv-dev/maps/${suffix}`;
      const [source] = await SourceConfiguration.findOrCreate({
        where: { datasource_id: id }, defaults: { source_type_id: 'EXTERNAL', url, headers: [] }, transaction,
      });
      if (source.url !== url) await source.update({ url }, { transaction });
      await SecurityConfiguration.findOrCreate({
        where: { datasource_id: id }, defaults: { security_type_id: 'OTHER', headers: [] }, transaction,
      });
    }

    const [styleLayer] = await DataLayer.findOrCreate({
      where: { id: styleLayerId },
      defaults: { name: 'Estilo base local', datasource_id: styleSourceId, owner_id: subjects.a, type: 'BASE', configuration: {} },
      transaction,
    });

    await seedAsset(styleLayer, AssetsType.DATALAYER, transaction, municipality.id);

    for (const [index, fixture] of Object.values(demoMaps).entries()) {
      const [layer] = await DataLayer.findOrCreate({
        where: { id: fixture.layer },
        defaults: {
          name: `Capa ${fixture.scope.toLowerCase()} local`, datasource_id: geoSourceId,
          owner_id: subjects.a, type: 'STATIC', configuration: {},
        },
        transaction,
      });
      await seedAsset(layer, AssetsType.DATALAYER, transaction, municipality.id);
      const [map, created] = await Map.findOrCreate({
        where: { id: fixture.id },
        defaults: {
          name: fixture.name, owner_id: subjects.a, style_url: styleLayerId, scope_type: fixture.scope,
          description: 'Mapa reproducible del entorno de desarrollo', map_image: '',
        },
        transaction,
      });
      if (created) await map.addMunicipality(municipality, { transaction });
      await seedAsset(map, AssetsType.MAP, transaction);
      const key = `e21e9cea-5d81-406c-9b9c-10a302e8d00${index + 1}`;
      const configuration = {
        key, name: referencePoint, type: 'circle', color: '#222222',
        opacity: 100, height: '14', unit: 'M', beforeKey: null, visibility: true, interactive: 'true',
      };
      const [association] = await MapDatalayer.findOrCreate({
        where: { map_id: map.id, datalayer_id: fixture.layer, key },
        defaults: { configuration },
        transaction,
      });
      // Upgrade the original seed only. A map edited by the user keeps its configuration.
      const previous = association.configuration;
      if (previous.name === referencePoint && previous.type === 'circle' && previous.radius === '14'
          && previous.interactive === true && Object.keys(previous).length === 7) {
        await association.update({ configuration }, { transaction });
      }
    }
  });
}
