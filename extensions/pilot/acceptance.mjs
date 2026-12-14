// SPDX-License-Identifier: EUPL-1.2
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const { chromium } = await import(process.env.PV_PLAYWRIGHT ?? 'playwright');
const origin = new URL(process.env.FRONTEND_URL).origin;
const dist = process.env.PV_PILOT_DIST;
const artifactRoot = path.resolve(process.env.PV_PILOT_ARTIFACTS ?? '.artifacts');
assert.ok(dist);
assert.equal(new URL(origin).hostname, '127.0.0.1', 'Run acceptance against the isolated pilot only');
const versionArtifact = (version) => path.join(artifactRoot, 'municipalities', version);
const compose = (version) => execFileSync(process.execPath, [
  'extensions/compose.mjs', dist, versionArtifact(version),
], { stdio: 'inherit' });

async function coreHash() {
  const files = (await readdir(path.join(dist, 'assets'), { withFileTypes: true, recursive: true }))
    .filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name)).sort();
  const hash = createHash('sha256');
  for (const file of [path.join(dist, 'index.html'), ...files]) hash.update(await readFile(file));
  return hash.digest('hex');
}

const browser = await chromium.launch({
  ...(process.env.PV_CHROME ? { executablePath: process.env.PV_CHROME } : {}),
  args: ['--disable-dev-shm-usage'],
});

async function request(page, method, url, data) {
  const result = await page.evaluate(async ({ method, url, data }) => {
    const response = await fetch(url, {
      method,
      credentials: 'same-origin',
      ...(data === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
    });
    return { status: response.status, text: await response.text() };
  }, { method, url, data });
  return { status: () => result.status, text: () => result.text, json: () => JSON.parse(result.text) };
}

async function session(username, password, expectedRole) {
  assert.ok(password, `Missing demo password for ${username}`);
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(15000);
  await page.goto(`${origin}/api/auth/login-url`);
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.locator('#kc-login').click();
  await page.waitForURL(`${origin}/municipalities**`);
  const user = await request(page, 'GET', `${origin}/api/getUser`);
  assert.equal(user.status(), 200, `${username}: ${user.text()}`);
  assert.deepEqual((await user.json()).roles, [expectedRole]);
  return page;
}

const api = `${origin}/api/municipalities`;
const suffix = randomUUID().slice(0, 8);
const body = (name, region = 'Valencia') => ({
  name, region, geographicalBoundary: {
    minLatitude: 39.44, minLongitude: -0.42, maxLatitude: 39.52, maxLongitude: -0.32,
  },
});

async function create(page, data) {
  const response = await request(page, 'POST', api, data);
  assert.equal(response.status(), 201, await response.text());
  return response.json();
}

try {
  compose('1.0.0');
  const hash = await coreHash();
  const guest = await browser.newContext();
  assert.equal((await guest.request.get(api)).status(), 401);
  const a = await session('pv-admin-a', process.env.PV_PILOT_PASSWORD_A, 'Admin');
  const b = await session('pv-admin-b', process.env.PV_PILOT_PASSWORD_B, 'Admin');
  const user = await session('pv-usuario', process.env.PV_PILOT_PASSWORD_USER, 'User');
  assert.equal((await request(user, 'GET', api)).status(), 403);

  const cityA = await create(a, body(`Municipio A ${suffix}`));
  const cityB = await create(b, body(`Municipio B ${suffix}`));
  assert.equal((await request(a, 'GET', `${api}/${cityA.id}`)).status(), 200);
  assert.equal((await request(b, 'GET', `${api}/${cityB.id}`)).status(), 200);
  assert.equal((await request(a, 'PUT', `${api}/${cityA.id}`, body(cityA.name, 'Comunitat Valenciana'))).status(), 200);
  const disposable = await create(a, body(`Municipio temporal ${suffix}`));
  assert.equal((await request(a, 'DELETE', `${api}/${disposable.id}`)).status(), 204);

  const forbidden = `${api}/${cityB.id}`;
  for (const response of [
    await request(a, 'GET', forbidden),
    await request(a, 'PUT', forbidden, body(cityB.name, 'Otra región')),
    await request(a, 'DELETE', forbidden),
    await request(a, 'GET', `${forbidden}/check-dependencies`),
  ]) assert.equal(response.status(), 403, await response.text());
  assert.equal((await request(b, 'GET', `${api}/${cityA.id}`)).status(), 403);
  const unchanged = await request(b, 'GET', `${api}/${cityB.id}`);
  assert.equal(unchanged.status(), 200);
  assert.equal((await unchanged.json()).region, 'Valencia');

  const paginated = await request(a, 'GET', `${api}?page=1&pageSize=50`);
  assert.equal(paginated.status(), 200);
  const { data } = await paginated.json();
  assert.ok(data.some(({ id }) => id === cityA.id));
  assert.ok(!data.some(({ id }) => id === cityB.id));
  const select = await request(a, 'GET', `${api}?select=true`);
  assert.equal(select.status(), 200);
  assert.ok(!(await select.json()).some(({ id }) => id === cityB.id));
  const byName = await request(a, 'GET', `${api}/name/${encodeURIComponent(cityB.name)}`);
  assert.equal(byName.status(), 200);
  assert.deepEqual(await byName.json(), []);

  for (const version of ['1.0.0', '1.0.1', '1.0.0']) {
    compose(version);
    const artifact = a.waitForResponse(`**/extensions/municipalities/${version}/module.js`);
    await a.reload();
    await a.getByText(cityA.name, { exact: true }).waitFor();
    assert.equal(await a.getByText(cityB.name, { exact: true }).count(), 0);
    assert.equal((await artifact).status(), 200);
    assert.equal(await coreHash(), hash);
  }
  console.log('Keycloak: dos sesiones Admin y una User. La API respondió 401 sin sesión y 403 sin permiso.');
  console.log('Fastify y PostgreSQL: altas, consulta, edición y baja propias. Listado, búsqueda, escritura y dependencias protegidos por pertenencia.');
  console.log(`Municipalities: 1.0.0 → 1.0.1 → 1.0.0 con el Core ${hash}.`);
} finally {
  await browser.close();
}
