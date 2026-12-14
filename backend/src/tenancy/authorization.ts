// SPDX-License-Identifier: EUPL-1.2
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { Op, QueryTypes, type WhereOptions } from 'sequelize';
import { validate } from 'uuid';
import { Asset } from '../models/asset.model.js';
import { DataLayer } from '../models/dataLayer.model.js';
import { DataSource } from '../models/dataSource.model.js';
import { Instance } from '../models/instance.model.js';
import { Map } from '../models/map.model.js';
import { Municipality } from '../models/municipality.model.js';
import { Plot } from '../models/plot.model.js';
import { Report } from '../models/report.model.js';
import { authProvider } from '../providers/provider-resolver.js';
import { municipalityIdsFor, municipalityMembershipEnabled } from '../services/municipality-membership.service.js';
import { getUserPermissions } from '../utils/access.utils.js';
import { requestMunicipality, resolveMunicipalScope, type MunicipalActor, type MunicipalScope } from './context.js';
import { municipalIdsQuery, withMunicipalScope, type MunicipalResource } from './predicates.js';

const resources = { map: Map, source: DataSource, layer: DataLayer, plot: Plot, report: Report, instance: Instance, asset: Asset };
const subjectsByParam = {
  mapId: 'map', dataSourceId: 'source', dataLayerId: 'layer', plotId: 'plot', reportId: 'report', instanceId: 'instance',
} as const;

const isScopedRoute = /^\/api\/(?:maps|dataSources|dataLayers|plots|reports|instances|assets|municipalities)(?:\/|$)/i;
const isCatalogRoute = /^\/api\/(?:dataSources|dataLayers)(?:\/|$)/i;

function tokenFrom(request: FastifyRequest) {
  return request.cookies.access_token ?? request.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
}

async function resolveActor(request: FastifyRequest): Promise<MunicipalActor | null> {
  const token = tokenFrom(request);
  if (!token) return null;
  let identity;
  try {
    identity = await authProvider.getUserInfo(token);
  } catch {
    return null;
  }
  const subject = identity.userInfo?.sub;
  if (typeof subject !== 'string' || !validate(subject)) return null;
  return {
    subject,
    roles: identity.roles,
    permissions: getUserPermissions(identity.userInfo),
    memberships: await municipalityIdsFor(subject),
  };
}

export async function municipalityForModule(request: FastifyRequest): Promise<string | null> {
  const cached = requestMunicipality.getStore();
  if (cached?.scope) return cached.scope.selected;
  const selection = (request.query as { municipality?: unknown }).municipality;
  if (typeof selection !== 'string' || !validate(selection)) return null;
  const actor = await resolveActor(request);
  if (!actor?.memberships.includes(selection.toLowerCase())) return null;
  const scope = resolveMunicipalScope(actor, selection);
  if (cached) cached.scope = scope;
  return scope.selected;
}

async function allowed(id: string, resource: MunicipalResource, scope: MunicipalScope, write: boolean, published: boolean, parent: WhereOptions = {}) {
  if (!validate(id)) return false;
  const model = resources[resource] as typeof Map;
  return Boolean(await model.count({ where: withMunicipalScope(resource, { ...parent, id }, scope, write, published) }));
}

function linkedBodyIds(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => item?.id).filter((id): id is string => typeof id === 'string') : [];
}

async function validateLinks(
  path: string, body: Record<string, unknown>, scope: MunicipalScope,
): Promise<boolean> {
  if (path === '/api/maps' || path === '/api/maps/:mapId') {
    const municipalities = body.municipalities;
    if (!Array.isArray(municipalities) || !municipalities.length ||
        !municipalities.every((id) => typeof id === 'string' && scope.municipalityIds.includes(id.toLowerCase()))) return false;
    const layers = [...linkedBodyIds(body.layers), ...(typeof body.style_url === 'string' ? [body.style_url] : [])];
    for (const id of layers) if (!(await allowed(id, 'layer', scope, true, false))) return false;
    for (const id of linkedBodyIds(body.plots)) if (!(await allowed(id, 'plot', scope, true, false))) return false;
  }
  if (isCatalogRoute.test(path) && typeof body.dataSource === 'string') {
    return allowed(body.dataSource, 'source', scope, true, false);
  }
  return true;
}

type RouteParams = Partial<Record<keyof typeof subjectsByParam | 'id' | 'layerId' | 'municipalityId', string>>;

function parentFilter(resource: MunicipalResource, params: RouteParams): WhereOptions {
  if (resource === 'plot' && params.dataLayerId) return { data_layer_id: params.dataLayerId };
  if (resource === 'report' && params.mapId) return { map_id: params.mapId };
  if (resource === 'instance' && params.reportId) return { report_id: params.reportId };
  return {};
}

async function canManageDependents(params: RouteParams, scope: MunicipalScope) {
  const subject = params.id ?? params.dataSourceId ?? params.plotId ?? params.dataLayerId;
  if (!subject || !validate(subject)) return true;

  let maps: string;
  if (params.id) {
    maps = 'SELECT map_id FROM municipality_map WHERE municipality_id = :subject';
  } else if (params.plotId) {
    maps = 'SELECT map_id FROM map_plot WHERE plot_id = :subject';
  } else {
    const layers = params.dataSourceId
      ? 'SELECT id FROM datalayer WHERE datasource_id = :subject'
      : 'SELECT CAST(:subject AS uuid)';
    if (params.dataSourceId) {
      const [unauthorizedLayer] = await DataLayer.sequelize!.query(
        `SELECT 1 FROM datalayer WHERE datasource_id = :subject AND id NOT IN (${municipalIdsQuery('layer', scope, true)}) LIMIT 1`,
        { replacements: { subject }, type: QueryTypes.SELECT },
      );
      if (unauthorizedLayer) return false;
    }
    maps = `SELECT map_id FROM map_datalayer WHERE datalayer_id IN (${layers})
      UNION SELECT id FROM map WHERE style_url IN (${layers})
      UNION SELECT mp.map_id FROM map_plot mp JOIN plot p ON p.id = mp.plot_id
        WHERE p.data_layer_id IN (${layers})`;
  }

  const [outsideScope] = await Map.sequelize!.query(
    `SELECT 1 FROM (${maps}) linked(map_id)
      WHERE linked.map_id NOT IN (${municipalIdsQuery('map', scope, true)}) LIMIT 1`,
    { replacements: { subject }, type: QueryTypes.SELECT },
  );
  return !outsideScope;
}

export function registerMunicipalAuthorization(server: FastifyInstance) {
  if (!municipalityMembershipEnabled()) return;

  server.addHook('onRequest', (request, _reply, done) => {
    const token = tokenFrom(request);
    if (token && !request.cookies.access_token) request.cookies.access_token = token;
    requestMunicipality.run({}, done);
  });

  server.get('/api/municipal-context', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const actor = await resolveActor(request);
    if (!actor && tokenFrom(request)) return reply.code(401).send({ error: 'Invalid session' });
    const municipalities = actor ? await Municipality.findAll({
      where: { id: { [Op.in]: actor.memberships } },
      attributes: ['id', 'name'],
      order: [['name', 'ASC']],
    }) : [];
    return { municipalities };
  });

  server.addHook('preHandler', async (request, reply) => {
    const path = request.routeOptions.url;
    if (!path || !isScopedRoute.test(path)) return;
    reply.header('Cache-Control', 'private, no-store');
    const actor = await resolveActor(request);
    const write = !['GET', 'HEAD'].includes(request.method) || path === '/api/maps/:mapId/reports/:reportId/file';
    if (write && !actor) return reply.code(401).send({ error: 'Invalid session' });

    const selection = (request.query as { municipality?: unknown }).municipality;
    const forbidden = () => reply.code(403).send({ error: 'Municipal membership required for this resource' });
    if (selection !== undefined && typeof selection !== 'string') return forbidden();
    let scope;
    try {
      scope = resolveMunicipalScope(actor, selection);
    } catch {
      return forbidden();
    }

    const params = request.params as RouteParams;
    if (params.id && path.startsWith('/api/municipalities') && !scope.municipalityIds.includes(params.id.toLowerCase())) return forbidden();
    if (write && !scope.municipalityIds.length && path !== '/api/municipalities') return forbidden();
    if (write && isCatalogRoute.test(path) && !path.includes('/plots') && scope.municipalityIds.length !== 1) {
      return reply.code(400).send({ error: 'Select a municipality before modifying the catalogue' });
    }
    const stream = !write && path.endsWith('/updateLayer');
    const plotRead = !write && Boolean(params.plotId) && Boolean(params.dataLayerId);
    for (const [param, resource] of Object.entries(subjectsByParam)) {
      const id = params[param as keyof typeof subjectsByParam];
      if (id && !(await allowed(id, resource, scope, write, stream || plotRead, parentFilter(resource, params)))) return forbidden();
    }
    if (params.id && path.startsWith('/api/assets') && !(await allowed(params.id, 'asset', scope, write, false))) return forbidden();
    if (params.layerId && !(await allowed(params.layerId, 'layer', scope, write, false))) return forbidden();
    if (write && request.body && !(await validateLinks(path, request.body as Record<string, unknown>, scope))) return forbidden();
    if ((request.method === 'DELETE' || path.endsWith('/check-dependencies')) &&
        (params.dataSourceId || params.dataLayerId || params.plotId || path.startsWith('/api/municipalities')) &&
        !(await canManageDependents(params, scope))) return forbidden();

    const context = requestMunicipality.getStore();
    if (!context) throw new Error('Municipal context unavailable');
    context.scope = scope;
    if (stream && actor && params.dataLayerId) {
      const id = params.dataLayerId;
      let checking = false;
      const timer = setInterval(async () => {
        if (checking) return;
        checking = true;
        try {
          const latest = resolveMunicipalScope(await resolveActor(request), selection);
          if (!latest.actor || !(await allowed(id, 'layer', latest, false, true))) reply.raw.end();
        } catch {
          reply.raw.end();
        } finally {
          checking = false;
        }
      }, 15_000);
      timer.unref();
      reply.raw.once('close', () => clearInterval(timer));
    }
  });
}
