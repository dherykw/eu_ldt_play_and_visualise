// SPDX-License-Identifier: EUPL-1.2
import { Op, literal, type WhereOptions } from 'sequelize';
import { validate } from 'uuid';
import { currentMunicipalScope, type MunicipalScope } from './context.js';

export type MunicipalResource = 'map' | 'source' | 'layer' | 'plot' | 'report' | 'instance' | 'asset';

function municipalityList(scope: MunicipalScope): string {
  const ids = scope.municipalityIds.map((id) => {
    if (!validate(id)) throw new Error('Invalid municipal identifier');
    return `'${id}'::uuid`;
  });
  return ids.length ? ids.join(', ') : 'NULL::uuid';
}

export function municipalIdsQuery(resource: MunicipalResource, scope: MunicipalScope, write = false, published = false): string {
  const ids = municipalityList(scope);
  const owning = (type: string) => `SELECT id FROM assets WHERE type = '${type}' AND municipality_id IN (${ids})`;
  const includesMunicipality = (map: string) =>
    `EXISTS (SELECT 1 FROM municipality_map mm WHERE mm.map_id = ${map}.id AND mm.municipality_id IN (${ids}))`;
  const visibleWhere = includesMunicipality('m');
  const publicWhere = `m.scope_type = 'PUBLIC'${scope.selected ? ` AND ${visibleWhere}` : ''}`;
  const managedWhere = write ? `${visibleWhere} AND NOT EXISTS (
    SELECT 1 FROM municipality_map mm WHERE mm.map_id = m.id AND
    NOT EXISTS (SELECT 1 FROM user_municipality um
      WHERE um.municipality_id = mm.municipality_id AND um.user_id = ${actorSql(scope)}))` : visibleWhere;
  const managedMaps = `SELECT m.id FROM map m WHERE ${managedWhere}`;
  const publicMaps = `SELECT m.id FROM map m WHERE ${publicWhere}`;
  const maps = write ? managedMaps : `${managedMaps} UNION ${publicMaps}`;
  const managedReports = `SELECT r.id FROM report r WHERE r.map_id IN (${managedMaps})`;
  const reports = write ? managedReports : `${managedReports} UNION SELECT r.id FROM report r
    WHERE r.scope = 'PUBLIC' AND r.map_id IN (${publicMaps})`;
  const sources = owning('DataSource');
  const layers = `SELECT d.id FROM datalayer d WHERE d.id IN (${owning('DataLayer')}) AND d.datasource_id IN (${sources})`;
  const publishedLayers = `SELECT md.datalayer_id FROM map_datalayer md WHERE md.map_id IN (${publicMaps})
    UNION SELECT m.style_url FROM map m WHERE m.id IN (${publicMaps})`;
  const plots = `SELECT p.id FROM plot p WHERE p.data_layer_id IN (${layers})`;
  const publishedPlots = `SELECT mp.plot_id FROM map_plot mp WHERE mp.map_id IN (${publicMaps})`;

  switch (resource) {
    case 'map': return maps;
    case 'source': return sources;
    case 'layer': return published && !write ? `${layers} UNION ${publishedLayers}` : layers;
    case 'plot': return published && !write ? `${plots} UNION ${publishedPlots}` : plots;
    case 'report': return reports;
    case 'instance': return `SELECT i.id FROM instance i WHERE i.report_id IN (${reports})`;
    case 'asset': return `SELECT a.id FROM assets a WHERE
      (a.type = 'Municipality' AND a.id IN (${ids})) OR a.id IN (${sources})
      OR a.id IN (${layers}) OR a.id IN (${plots})
      OR a.id IN (${managedMaps}) OR a.id IN (${managedReports})`;
  }
}

function actorSql(scope: MunicipalScope): string {
  const subject = scope.actor?.subject;
  if (!subject) return 'NULL::uuid';
  if (!validate(subject)) throw new Error('Invalid municipal subject');
  return `'${subject}'::uuid`;
}

export function withMunicipalScope(
  resource: MunicipalResource,
  where: WhereOptions = {},
  scope = currentMunicipalScope(),
  write = false,
  published = false,
): WhereOptions {
  if (!scope) return where;
  return { [Op.and]: [where, { id: { [Op.in]: literal(`(${municipalIdsQuery(resource, scope, write, published)})`) } }] };
}
