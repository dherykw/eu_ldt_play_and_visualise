// SPDX-License-Identifier: EUPL-1.2
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fastify from 'fastify';
import ajvErrors from 'ajv-errors';
import { setupDB, sequelize } from '../../backend/dist/config/db.js';
import { registerPlugins } from '../../backend/dist/plugins/index.js';
import { authRoutes } from '../../backend/dist/routes/auth.routes.js';
import { CookiesPolicyRoutes } from '../../backend/dist/routes/cookies-policy.routes.js';
import { CookiesRoutes } from '../../backend/dist/routes/cookies.routes.js';
import { municipalitiesRoutes } from '../../backend/dist/routes/municipality.routes.js';
import * as municipalHandlers from '../../backend/dist/controllers/municipality.controller.js';
import * as municipalSchemas from '../../backend/dist/schemas/municipality.schema.js';
import { Roles } from '../../backend/dist/types/roles.enum.js';
import { registerBackendModules } from './backend-modules.mjs';
import { upstreamCapabilities } from './upstream-capabilities.mjs';
import { demoGeoJson, demoStyle, seedMaps } from '../local/seed-maps.mjs';
import { toolsRoutes } from '../../backend/dist/routes/tools.routes.js';

const root = path.resolve(process.env.PV_PILOT_DIST
  ?? fileURLToPath(new URL('../../frontend/dist', import.meta.url)));
const require = createRequire(import.meta.url);
const mime = require('mime-types');
const port = Number(process.env.PORT);
if (process.env.MUNICIPALITY_ACCESS_MODE !== 'membership' || !Number.isInteger(port) || port < 1) {
  throw new Error('The pilot requires membership mode and a PORT');
}
const origin = `http://127.0.0.1:${port}`;
const app = fastify({
  logger: { level: 'warn' },
  forceCloseConnections: true,
  ajv: { customOptions: { allErrors: true, strict: false, removeAdditional: false }, plugins: [ajvErrors] },
});
await registerPlugins(app);
for (const plugin of [authRoutes, CookiesRoutes, CookiesPolicyRoutes, toolsRoutes]) {
  await app.register(plugin, { prefix: '/api' });
}
const dev = process.env.PV_LOCAL_DEV === '1';
const manifestPath = path.join(root, 'extensions', 'manifest.json');
const revision = async () => createHash('sha256').update(await readFile(manifestPath)).digest('hex');
if (dev) {
  await registerBackendModules(app, root, {
    municipalities: { handlers: municipalHandlers, schemas: municipalSchemas, roles: Roles },
    ...upstreamCapabilities(),
  });
  app.get('/__pv-dev/maps/reference.geojson', async () => demoGeoJson);
  app.get('/__pv-dev/maps/style.json', async () => demoStyle);
  app.get('/__pv-dev/revision', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
    return { revision: await revision() };
  });
  app.get('/__pv-dev/client.js', async (_request, reply) =>
    reply.header('Cache-Control', 'no-store').type('text/javascript')
      .send(createReadStream(new URL('../local/reload.js', import.meta.url))));
} else {
  await app.register(municipalitiesRoutes, { prefix: '/api' });
}
app.get('/setup.json', async () => ({ apiBaseUrl: `${origin}/api` }));
app.get('/pilot-ready', async () => ({ ready: true }));
app.setNotFoundHandler(async (request, reply) => {
  const { pathname } = new URL(request.url, origin);
  if (request.method !== 'GET' || pathname.startsWith('/api/')) return reply.code(404).send();
  if (pathname.startsWith('/extensions/') && pathname !== '/extensions/manifest.json') {
    const [, , id, version, ...segments] = pathname.split('/');
    const name = segments.join('/');
    const manifest = await readFile(manifestPath, 'utf8').then(JSON.parse).catch((error) => {
      if (error.code === 'ENOENT') return { modules: [] };
      throw error;
    });
    const artifact = manifest.modules.find((module) => module.id === id && module.version === version);
    if (!artifact || name === artifact.server || !Object.hasOwn(artifact.files ?? {}, name)) {
      return reply.code(404).send();
    }
  }
  let file = path.resolve(root, `.${pathname}`);
  const info = await stat(file).catch(() => undefined);
  if (!file.startsWith(`${root}/`) || !info?.isFile()) {
    if (path.extname(pathname) || pathname.startsWith('/extensions/')) return reply.code(404).send();
    file = path.join(root, 'index.html');
  }
  reply.header('Cache-Control', pathname.startsWith('/extensions/') && pathname.endsWith('.js')
    ? 'public, max-age=31536000, immutable' : 'no-store');
  if (dev && file === path.join(root, 'index.html')) {
    const [html, initialRevision] = await Promise.all([readFile(file, 'utf8'), revision()]);
    const loader = `<script src="/__pv-dev/client.js" data-revision="${initialRevision}" defer></script>`;
    return reply.type('text/html').send(html.replace('</body>', loader + '</body>'));
  }
  return reply.type(mime.lookup(file) || 'application/octet-stream').send(createReadStream(file));
});
app.addHook('onClose', async () => { await sequelize.close(); });
await setupDB();
if (dev && process.env.PV_LOCAL_SEED_MARKER) {
  const { seedMunicipalities } = await import('../local/fixtures.mjs');
  await seedMunicipalities(process.env.PV_LOCAL_SEED_MARKER);
  await seedMaps(origin);
}
await app.listen({ host: '127.0.0.1', port });
console.log(`Play & Visualise local: ${origin}`);
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void app.close(); });
