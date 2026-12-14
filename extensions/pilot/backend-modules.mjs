// SPDX-License-Identifier: EUPL-1.2
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { validate } from 'uuid';
import { Asset } from '../../backend/dist/models/asset.model.js';
import { municipalityForModule } from '../../backend/dist/tenancy/authorization.js';
import { modulesFor, parseDeployment } from '../../frontend/src/extensions/registry.ts';

export async function registerBackendModules(app, site, host) {
  const manifest = JSON.parse(await readFile(path.join(site, 'extensions', 'manifest.json'), 'utf8'));
  const deployed = parseDeployment(manifest);
  const unrestricted = new Set(modulesFor(deployed, null).map(({ id }) => id));
  const municipalities = [...new Set(deployed.flatMap((artifact) => artifact.municipalities ?? []))];
  const availableByMunicipality = new Map(municipalities.map((municipality) => [
    municipality, new Set(modulesFor(deployed, municipality).map(({ id }) => id)),
  ]));
  const original = new Map(manifest.modules.map((artifact) => [artifact.id, artifact]));
  for (const { id, version } of deployed) {
    const artifact = original.get(id);
    if (artifact.server === undefined) continue;
    if (artifact.server !== 'server.mjs') throw new Error(`Invalid backend entry: ${id}`);
    const file = path.join(site + '-server', id, version, artifact.server);
    const digest = createHash('sha256').update(await readFile(file)).digest('hex');
    if (digest !== artifact.files?.[artifact.server]) throw new Error(`Invalid backend digest: ${id}`);
    const module = await import(pathToFileURL(file));
    if (module.id !== id || module.version !== artifact.serverVersion || typeof module.register !== 'function') {
      throw new Error(`Invalid backend contract: ${id}@${version}`);
    }
    const eligible = unrestricted.has(id) ? undefined
      : municipalities.filter((municipality) => availableByMunicipality.get(municipality).has(id));
    await app.register(async (server) => {
      if (eligible) {
        server.addHook('preHandler', async (request, reply) => {
          reply.header('Cache-Control', 'private, no-store');
          let selected = await municipalityForModule(request);
          if (id === 'catalog' && request.routeOptions.url === '/api/notifications/:DATALAYER_ID/:API_KEY') {
            const layerId = request.params.DATALAYER_ID;
            if (typeof layerId === 'string' && validate(layerId)) {
              selected = (await Asset.findOne({
                where: { id: layerId, type: 'DataLayer' }, attributes: ['municipality_id'],
              }))?.getDataValue('municipality_id');
            }
          }
          if (!eligible.includes(selected)) return reply.code(404).send({ error: 'Module unavailable' });
        });
      }
      await module.register(server, host, { municipalities: eligible });
    }, { prefix: '/api' });
  }
}
