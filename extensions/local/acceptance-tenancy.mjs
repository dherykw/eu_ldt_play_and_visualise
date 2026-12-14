// SPDX-License-Identifier: EUPL-1.2
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { until } from './processes.mjs';
import { demoMaps, referencePoint } from './map-demo.mjs';

const state = path.resolve(process.env.PV_LOCAL_STATE ?? '.pv-local');
const { url } = JSON.parse(await readFile(path.join(state, 'status.json'), 'utf8'));
assert.equal(new URL(url).hostname, '127.0.0.1');
process.loadEnvFile(path.join(state, 'credentials.env'));
const { chromium } = await import(process.env.PV_PLAYWRIGHT ?? 'playwright');
const browser = await chromium.launch({
  ...(process.env.PV_CHROME ? { executablePath: process.env.PV_CHROME } : {}),
  args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader'],
});

async function login(username, password) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(url + '/api/auth/login-url');
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.locator('#kc-login').click();
  await page.waitForURL((address) => address.origin === url && !address.pathname.startsWith('/api/'));
  const consent = page.getByRole('button', { name: 'Accept and continue', exact: true });
  if (await consent.waitFor({ timeout: 3500 }).then(() => true, () => false)) await consent.click();
  return page;
}

async function get(view, route, expected = 200) {
  const response = await view.request.get(url + '/api' + route);
  assert.equal(response.status(), expected, `GET ${route}: ${await response.text()}`);
  return response;
}

const list = async (view, route) => (await get(view, route)).json();
const mapPublic = demoMaps.public;
const mapPrivate = demoMaps.private;
let a;
let reports;
let reportId;

try {
  a = await login('pv-admin-a', process.env.PV_PILOT_PASSWORD_A);
  const b = await login('pv-admin-b', process.env.PV_PILOT_PASSWORD_B);
  const anonymous = await browser.newPage();

  const contextA = await list(a, '/municipal-context');
  const contextB = await list(b, '/municipal-context');
  assert.deepEqual(contextA.municipalities.map(({ name }) => name), ['Municipio local A']);
  assert.deepEqual(contextB.municipalities.map(({ name }) => name), ['Municipio local B']);
  assert.deepEqual((await list(anonymous, '/municipal-context')).municipalities, []);
  const cityA = contextA.municipalities[0].id;
  const cityB = contextB.municipalities[0].id;

  for (const [view, otherCity] of [[a, cityB], [b, cityA]]) {
    await get(view, '/municipalities/' + otherCity, 403);
    await get(view, '/maps?municipality=' + otherCity, 403);
    await get(view, '/reports?municipality=' + otherCity, 403);
  }

  const mapsA = await list(a, '/maps?page=1&pageSize=50');
  const mapsB = await list(b, '/maps?page=1&pageSize=50');
  assert.ok(mapsA.data.some(({ id }) => id === mapPrivate.id));
  assert.ok(mapsB.data.some(({ id }) => id === mapPublic.id));
  assert.ok(!mapsB.data.some(({ id }) => id === mapPrivate.id));
  assert.equal(mapsB.pagination.total, mapsB.data.length);

  const sourcesA = await list(a, '/dataSources?page=1&pageSize=50');
  const sourcesB = await list(b, '/dataSources?page=1&pageSize=50');
  const sourceA = sourcesA.data.find(({ name }) => name === 'Fuente GeoJSON local');
  const sourceB = sourcesB.data.find(({ name }) => name === 'Fuente GeoJSON municipio B');
  assert.ok(sourceA && sourceB);
  assert.ok(!sourcesA.data.some(({ id }) => id === sourceB.id));
  assert.ok(!sourcesB.data.some(({ id }) => id === sourceA.id));
  await get(a, '/dataSources/' + sourceB.id, 403);
  await get(b, '/dataSources/' + sourceA.id, 403);
  const forced = new URLSearchParams({
    page: '1', pageSize: '50', filters: JSON.stringify([{ field: 'id', op: 'eq', value: sourceA.id }]),
  });
  const deniedList = await list(b, '/dataSources?' + forced);
  assert.deepEqual(deniedList.data, []);
  assert.equal(deniedList.pagination.total, 0);
  await get(b, '/assets/' + sourceA.id, 403);
  await get(b, '/dataLayers/' + mapPrivate.layer + '/plots', 403);
  await get(b, '/maps/' + mapPrivate.id, 403);
  await get(b, '/maps/' + mapPrivate.id + '/data', 403);
  await get(b, '/maps/' + mapPublic.id + '?municipality=' + cityB, 403);
  await get(anonymous, '/maps/' + mapPublic.id);
  await get(anonymous, '/maps/' + mapPrivate.id, 403);
  await get(anonymous, '/dataLayers/' + mapPrivate.layer + '/updateLayer?type=geo', 403);
  const streamRoute = `/api/dataLayers/${mapPublic.layer}/updateLayer?type=geo`;
  const streamPending = anonymous.waitForResponse((response) => response.url() === url + streamRoute);
  await anonymous.goto(`${url}/maps_visualisation/${mapPublic.id}`);
  const stream = await streamPending;
  assert.equal(stream.status(), 200);
  assert.match(stream.headers()['content-type'], /^text\/event-stream/);
  assert.ok((await stream.text()).includes(referencePoint));

  const map = await list(a, '/maps/' + mapPublic.id);
  assert.equal((await list(b, '/maps/' + mapPublic.id)).actions.readOnly, true);
  const draft = {
    name: `Mapa QA ${randomUUID().slice(0, 8)}`, scope: 'PRIVATE', description: 'Prueba municipal',
    style_url: map.style_url, layers: [], plots: [], municipalities: [cityA],
  };
  const crossed = await b.request.post(url + '/api/maps', { data: { ...draft, municipalities: [cityB] } });
  assert.equal(crossed.status(), 403, 'A municipality cannot attach a private base layer from another municipality');
  const wrongMunicipality = await b.request.post(url + '/api/maps', { data: draft });
  assert.equal(wrongMunicipality.status(), 403, 'A municipality cannot create maps in a foreign municipality');

  reports = '/api/maps/' + mapPublic.id + '/reports';
  const reportBody = {
    name: `Informe municipal ${randomUUID().slice(0, 8)}`, description: 'Prueba de aislamiento',
    scope: 'PRIVATE', layers: [map.layers[0].layerId], plots: [], frecuency: 'DTSTART:20990101T080000Z',
  };
  const create = await a.request.post(url + reports, { data: reportBody });
  assert.equal(create.status(), 201, await create.text());
  reportId = (await create.json()).id;
  await get(a, '/maps/' + mapPublic.id + '/reports/' + reportId);
  await get(b, '/maps/' + mapPublic.id + '/reports/' + reportId, 403);
  await get(b, '/maps/' + mapPublic.id + '/reports/' + reportId + '/file', 403);
  const reportsB = await list(b, '/reports');
  assert.ok(!reportsB.some(({ id }) => id === reportId));
  const publishReport = await a.request.put(url + reports + '/' + reportId, { data: { ...reportBody, scope: 'PUBLIC' } });
  assert.equal(publishReport.status(), 200, await publishReport.text());
  await get(b, '/maps/' + mapPublic.id + '/reports/' + reportId);
  await get(b, '/maps/' + mapPublic.id + '/reports/' + reportId + '/file', 403);

  await a.goto(url + '/datasources');
  const selector = a.getByTestId('municipality-context-select');
  await selector.waitFor({ state: 'visible' });
  assert.match(await selector.innerText(), /Municipio local A/);
  assert.doesNotMatch(await selector.innerText(), /Municipio local B/);
  const scopedRequest = a.waitForResponse((response) =>
    new URL(response.url()).pathname === '/api/dataSources' &&
    new URL(response.url()).searchParams.get('municipality') === cityA);
  await selector.selectOption(cityA);
  assert.equal((await scopedRequest).status(), 200);
  assert.equal(new URL(a.url()).searchParams.get('municipality'), cityA);
  const policyFile = process.env.PV_LOCAL_TENANCY_TEST_POLICY;
  if (policyFile) {
    const original = await readFile(policyFile, 'utf8');
    const stage = `${policyFile}.${process.pid}.tmp`;
    const publish = async (data) => {
      await writeFile(stage, data, { mode: 0o600 });
      await rename(stage, policyFile);
    };
    const reportsForB = url + '/api/reports?municipality=' + cityB;
    const reportsStatus = async () => (await b.request.get(reportsForB).catch(() => undefined))?.status();
    assert.equal(await reportsStatus(), 200);
    try {
      await publish(JSON.stringify({ ...JSON.parse(original), reporting: [cityA] }));
      await until('municipal deployment policy', async () => (await reportsStatus()) === 404);
      await get(a, '/reports?municipality=' + cityA);
      await get(anonymous, '/maps/' + mapPublic.id);
      console.log('La política de despliegue mantiene Reporting para A y lo retira de B.');
    } finally {
      await publish(original);
      await until('restored deployment policy', async () => (await reportsStatus()) === 200);
    }
  }

  console.log('Aislamiento municipal verificado con dos administradores y una sesión anónima. Catálogo, mapas, capas, SSE, gráficos, informes, activos y selector.');
} finally {
  if (reportId) await a.request.delete(url + reports + '/' + reportId);
  await browser.close();
}
