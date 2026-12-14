// SPDX-License-Identifier: EUPL-1.2
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { readdir, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { demoMaps, referencePoint } from './map-demo.mjs';
import { until } from './processes.mjs';

const state = path.resolve(process.env.PV_LOCAL_STATE ?? '.pv-local');
const source = path.resolve(process.env.PV_LOCAL_MODULES_DIR ?? 'extensions');
const manifest = path.join(state, 'site/extensions/manifest.json');
const { chromium } = await import(process.env.PV_PLAYWRIGHT ?? 'playwright');
const status = async () => JSON.parse(await readFile(path.join(state, 'status.json'), 'utf8'));
const { url } = await status();
assert.equal(new URL(url).hostname, '127.0.0.1');
process.loadEnvFile(path.join(state, 'credentials.env'));
const select = (name) => execFileSync(process.execPath, ['extensions/local/cli.mjs', 'profile', name], {
  env: process.env, encoding: 'utf8',
});

async function hashCore() {
  const dist = path.join(state, 'site');
  const files = (await readdir(path.join(dist, 'assets'), { withFileTypes: true, recursive: true }))
    .filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name)).sort();
  const hash = createHash('sha256');
  for (const file of [path.join(dist, 'index.html'), ...files]) hash.update(await readFile(file));
  return hash.digest('hex');
}

const browser = await chromium.launch({
  ...(process.env.PV_CHROME ? { executablePath: process.env.PV_CHROME } : {}),
  args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader'],
});
const sentinel = path.join(source, 'municipalities', `reload-qa-${randomUUID()}.mjs`);
const city = 'Municipio local A';
let inspectedPage;
let reportsPath;
let createdReport;
let createdMap;
const statusOf = async (view, endpoint) => (await view.request.get(url + endpoint)).status();

try {
  select('full');
  const core = await hashCore();
  const authenticatedContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await authenticatedContext.newPage();
  inspectedPage = page;
  page.on('pageerror', (error) => console.error(error.message));
  page.setDefaultTimeout(20000);
  await page.goto(`${url}/api/auth/login-url`);
  await page.locator('#username').fill('pv-admin-a');
  await page.locator('#password').fill(process.env.PV_PILOT_PASSWORD_A);
  await page.locator('#kc-login').click();
  await page.waitForURL((address) => address.origin === url && !address.pathname.startsWith('/api/'));
  await page.goto(`${url}/municipalities`);
  await page.getByTestId('main-page-article').getByText(city, { exact: true }).waitFor();
  assert.equal(await page.getByTestId('main-page-article').getByText('Municipio local B', { exact: true }).count(), 0);
  const accept = page.getByRole('button', { name: 'Accept and continue', exact: true });
  const hasConsentDialog = await accept.waitFor({ timeout: 2500 }).then(() => true, () => false);
  if (hasConsentDialog) {
    await accept.click();
    await accept.waitFor({ state: 'hidden' });
  }

  const firstVersion = (await status()).modules.municipalities;
  const autoRelease = page.waitForResponse((response) =>
    /\/extensions\/municipalities\/1\.0\.0-dev\.[a-f0-9]+\/module.js$/.test(response.url())
    && !response.url().includes(firstVersion));
  await writeFile(sentinel, 'export const watcherProbe = true;\n', { flag: 'wx' });
  assert.equal((await autoRelease).status(), 200);
  await page.getByTestId('main-page-article').getByText(city, { exact: true }).waitFor();
  const watched = JSON.parse(await readFile(manifest, 'utf8')).modules.find(({ id }) => id === 'municipalities');
  assert.notEqual(watched.version, firstVersion);
  assert.equal(await page.evaluate(async (entry) => (await fetch(entry)).status, watched.entry.replace('module.js', 'server.mjs')), 404);
  assert.equal(await hashCore(), core);
  await rm(sentinel);
  await until('rollback of the watched artefact', async () => (await status()).modules.municipalities === firstVersion);

  const publicMap = demoMaps.public;
  const privateMap = demoMaps.private;
  const mapsPath = `/maps_visualisation/${publicMap.id}`;
  reportsPath = `/api/maps/${publicMap.id}/reports`;
  const plotsPath = `/dataLayers/${publicMap.layer}/plots`;
  const mapPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  inspectedPage = mapPage;
  mapPage.on('pageerror', (error) => console.error(error.message));
  await mapPage.goto(`${url}/maps`);
  await mapPage.waitForURL(`${url}/maps_visualisation`);
  await mapPage.getByTestId('map-grid-container').getByText(publicMap.name, { exact: true }).waitFor();
  assert.equal(await mapPage.getByText(privateMap.name, { exact: true }).count(), 0);
  const search = mapPage.getByTestId('search-filter-input').locator('input');
  await search.waitFor();
  const [filtered] = await Promise.all([
    mapPage.waitForResponse((response) =>
      new URL(response.url()).pathname === '/api/maps' &&
      new URL(response.url()).searchParams.get('filters')?.includes(publicMap.name)),
    search.fill(publicMap.name),
  ]);
  assert.equal(filtered.status(), 200);
  const pagination = await mapPage.request.get(`${url}/api/maps?page=1&pageSize=1`);
  assert.equal((await pagination.json()).pagination.pageSize, 1);

  const layer = mapPage.waitForResponse(`**/api/dataLayers/${publicMap.layer}/updateLayer?type=geo`);
  await mapPage.goto(url + mapsPath);
  const canvas = mapPage.locator('.maplibregl-canvas');
  await canvas.waitFor();
  const stream = await layer;
  assert.equal(stream.status(), 200);
  assert.match(stream.headers()['content-type'], /^text\/event-stream/);
  const eventData = (await stream.text()).split('\n')
    .filter((line) => line.startsWith('data:'))
    .map((line) => JSON.parse(line.slice(5).trim()));
  assert.ok(eventData.some(({ data }) =>
    data?.features?.some(({ properties }) => properties.name === referencePoint)));
  assert.ok(eventData.some(({ message }) => message === 'done'));
  await mapPage.waitForFunction(() => Number(/Zoom: ([\d.]+)/.exec(document.body.innerText)?.[1]) > 8);
  const box = await canvas.boundingBox();
  for (let attempt = 0; attempt < 20; attempt++) {
    await mapPage.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    if (await mapPage.getByText(referencePoint, { exact: true }).isVisible()) break;
    await mapPage.waitForTimeout(250);
  }
  await mapPage.getByText(referencePoint, { exact: true }).waitFor();
  await mapPage.getByRole('button', { name: 'Compare', exact: true }).click();
  await mapPage.getByTestId('map-compare-right').locator('.maplibregl-canvas').waitFor();
  await mapPage.goto(`${url}/embed${mapsPath}`);
  await canvas.waitFor();
  assert.equal(await mapPage.getByTestId('maps_sidebar_link').count(), 0);
  const imageURL = `${url}/api/maps/${publicMap.id}/image?` +
    new URLSearchParams({ exportData: JSON.stringify({ format: 'png', width: 200, height: 120, legend: false, layers: [] }) });
  const image = await mapPage.request.get(imageURL);
  assert.equal(image.status(), 200, image.status() === 200 ? undefined : await image.text());
  assert.equal((await image.body()).readUInt32BE(), 0x89504e47);
  assert.equal(await statusOf(mapPage, `/api/maps/${privateMap.id}`), 403);
  assert.equal(await statusOf(mapPage, `/api/dataLayers/${privateMap.layer}/updateLayer?type=geo`), 403);
  assert.equal(await statusOf(page, `/api/maps/${privateMap.id}`), 200);

  inspectedPage = page;
  await page.goto(url + mapsPath);
  await page.getByRole('button', { name: 'Map Settings', exact: true }).click();
  await page.getByTestId('map-name-display').filter({ hasText: publicMap.name }).waitFor();
  await page.getByTestId('edit-map-button').click();
  await page.getByRole('textbox', { name: /description/i }).waitFor();
  await page.goto(`${url}/datasources`);
  await page.getByText('Fuente GeoJSON local', { exact: true }).waitFor();
  await page.goto(`${url}/dataLayers`);
  await page.getByText('Estilo base local', { exact: true }).waitFor();
  await page.goto(url + plotsPath);
  await page.getByRole('button', { name: 'Create Plot', exact: true }).waitFor();
  assert.equal(await statusOf(page, '/api' + plotsPath), 200);
  await page.goto(`${url}/assets`);
  await page.getByText('Assets', { exact: true }).waitFor();
  await page.goto(`${url}/log-revision`);
  await page.getByText('Log Revision', { exact: true }).waitFor();

  const mapRaw = await page.request.get(`${url}/api/maps/${publicMap.id}`);
  const mapRecord = await mapRaw.json();
  const draft = {
    name: `Mapa de prueba ${randomUUID().slice(0, 8)}`, scope: 'PRIVATE',
    description: 'Mapa temporal de la prueba modular',
    style_url: mapRecord.style_url, municipalities: mapRecord.municipalities.map(({ id }) => id),
    layers: mapRecord.layers.map(({ id, configuration }) => ({ id, configuration })), plots: [],
  };
  const creation = await page.request.post(url + '/api/maps', { data: draft });
  assert.equal(creation.status(), 201, creation.ok() ? undefined : await creation.text());
  createdMap = (await creation.json()).id;
  const description = 'Mapa temporal editado';
  const edit = await page.request.put(`${url}/api/maps/${createdMap}`, { data: { ...draft, description } });
  assert.equal(edit.status(), 200, edit.ok() ? undefined : await edit.text());
  const edited = await page.request.get(`${url}/api/maps/${createdMap}`);
  assert.equal((await edited.json()).description, description);

  const due = Date.now() + 15_000;
  const nextRun = new Date(due).toISOString().replaceAll(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const label = `Informe de prueba ${randomUUID().slice(0, 8)}`;
  const create = await page.request.post(url + reportsPath, { data: {
    name: label, description: 'Informe programado de la prueba modular', scope: 'PUBLIC',
    layers: [mapRecord.layers[0].layerId], plots: [], frecuency: `DTSTART:${nextRun}`,
  } });
  assert.equal(create.status(), 201, create.status() === 201 ? undefined : await create.text());
  createdReport = (await create.json()).id;
  await page.goto(`${url}/reports`);
  await page.getByText(label, { exact: true }).waitFor();
  const full = JSON.parse(await readFile(manifest, 'utf8'));
  const reporting = full.modules.find(({ id }) => id === 'reporting');

  console.log('Maps y Catálogo: catálogo, filtro, paginación, editor, escritura, comparación, PNG, embed y SSE validados.');
  const log = path.join(state, 'api.log');
  const endOfLog = (await readFile(log, 'utf8')).length;
  select('maps');
  assert.deepEqual(Object.keys((await status()).modules).sort(), ['catalog', 'charts', 'maps', 'municipalities', 'visualization']);
  await page.waitForURL(`${url}/not-found`);
  assert.equal(await statusOf(page, '/api/reports'), 404);
  assert.equal(await statusOf(page, '/api/instances'), 404);
  assert.equal(await statusOf(page, reporting.entry), 404);
  assert.equal(await statusOf(page, reportsPath + '/' + createdReport), 404);
  assert.equal(await statusOf(page, '/api/maps/' + publicMap.id), 200);
  assert.match((await readFile(log, 'utf8')).slice(endOfLog), /Reporting scheduler stopped/);

  const isolatedPage = await authenticatedContext.newPage();
  await isolatedPage.route('**/__pv-dev/client.js', (route) => route.abort());
  inspectedPage = isolatedPage;
  select('catalog');
  for (const [pathname, endpoint] of [
    ['/maps_visualisation', '/api/maps'],
    [mapsPath, '/api/maps/' + publicMap.id],
    [plotsPath, '/api' + plotsPath],
    ['/reports', '/api/reports'],
    ['/assets', '/api/assets'],
    ['/log-revision', '/api/instances'],
  ]) {
    await isolatedPage.goto(url + pathname, { waitUntil: 'commit' });
    await isolatedPage.waitForURL(`${url}/not-found`);
    assert.equal(await statusOf(isolatedPage, endpoint), 404);
  }
  await isolatedPage.goto(url + '/');
  await isolatedPage.waitForURL(`${url}/datasources`);
  await isolatedPage.getByText('Fuente GeoJSON local', { exact: true }).waitFor();
  assert.equal(await isolatedPage.getByTestId('maps_sidebar_link').count(), 0);

  select('municipalities');
  assert.equal(await statusOf(isolatedPage, '/api/dataSources'), 404);
  assert.equal(await statusOf(isolatedPage, '/api/dataLayers'), 404);
  assert.equal(await statusOf(mapPage, `/api/dataLayers/${publicMap.layer}/updateLayer?type=geo`), 404);
  await isolatedPage.goto(`${url}/municipalities`);
  await isolatedPage.getByTestId('main-page-article').getByText(city, { exact: true }).waitFor();

  console.log('Retirada comprobada para Maps, Catálogo, Gráficos, Reporting y las rutas de compatibilidad.');
  await new Promise((resolve) => setTimeout(resolve, Math.max(0, due + 1000 - Date.now())));
  const reenabled = Date.now();
  select('full');
  const recovered = await mapPage.request.get(`${url}/api/maps/${publicMap.id}`);
  assert.equal(recovered.status(), 200);
  assert.equal((await recovered.json()).id, publicMap.id);
  const filter = new URLSearchParams({ filters: JSON.stringify([{ field: 'report_id', op: 'eq', value: createdReport }]) });
  let instance;
  const end = Date.now() + 65_000;
  do {
    const response = await page.request.get(`${url}/api/instances?${filter}`);
    assert.equal(response.status(), 200, response.status() === 200 ? undefined : await response.text());
    [instance] = await response.json();
    if (!instance) await new Promise((resolve) => setTimeout(resolve, 750));
  } while (!instance && Date.now() < end);
  assert.ok(instance, 'scheduled report did not generate an instance after reactivation');
  assert.ok(Date.parse(instance.created_at) >= reenabled - 1000, 'report was executed while its worker was disabled');
  const documentPath = `${reportsPath}/${createdReport}/instances/${instance.id}/file`;
  const pdf = await page.request.get(url + documentPath);
  assert.equal(pdf.status(), 200);
  assert.equal((await pdf.body()).subarray(0, 4).toString(), '%PDF');
  select('maps');
  assert.equal(await statusOf(page, documentPath), 404);
  select('full');
  const restored = await page.request.get(url + documentPath);
  assert.equal(restored.status(), 200);
  assert.deepEqual(await restored.body(), await pdf.body());
  assert.equal(await hashCore(), core);
  console.log(`Recarga automática, retirada y recuperación de Municipalities (UI/API) verificadas con el Core ${core}.`);
  console.log('Catálogo, Gráficos, Reporting y Assets: retirada de rutas y API, reactivación y PDF persistido validados.');
} catch (error) {
  if (inspectedPage) {
    const summary = await inspectedPage.evaluate(() => ({
      route: location.pathname,
      body: document.body.innerText.slice(0, 900),
      api: performance.getEntriesByType('resource').map((entry) => [new URL(entry.name).pathname, entry.responseStatus])
        .filter(([name]) => name.startsWith('/extensions/') || name.startsWith('/api/maps')),
    })).catch(() => undefined);
    console.error(summary);
  }
  throw error;
} finally {
  await rm(sentinel, { force: true });
  select('full');
  if (createdMap && inspectedPage) {
    await inspectedPage.context().request.delete(`${url}/api/maps/${createdMap}`).catch(() => undefined);
  }
  if (createdReport && inspectedPage) {
    await inspectedPage.context().request.delete(url + reportsPath + '/' + createdReport).catch(() => undefined);
  }
  await browser.close();
}
