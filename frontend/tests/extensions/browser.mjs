// SPDX-License-Identifier: EUPL-1.2
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cp, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const { chromium } = await import(process.env.PV_PLAYWRIGHT ?? 'playwright')
const working = await mkdtemp(path.join(tmpdir(), 'pv-extension-browser-'))
const dist = path.join(working, 'dist')
const artifacts = path.join(working, 'artifacts')
const defaultStyle = 'https://tiles.openfreemap.org/styles/positron'
const bounds = { minLatitude: 39.44, minLongitude: -0.42, maxLatitude: 39.52, maxLongitude: -0.32 }
const city = { id: 'a', name: 'Municipio de referencia', region: 'Valencia', geographicalBoundary: bounds }
const map = {
  id: 'map-a', name: 'Mapa municipal de referencia', scope: 'PUBLIC', municipalities: [city], plots: [],
  style_url: 'style-a',
  layers: [{ id: 'layer-a', configuration: {
    key: 'points', name: 'Puntos', type: 'circle', color: '#222222',
    opacity: 100, height: '14', unit: 'M', beforeKey: null, visibility: true, interactive: 'true',
  } }],
}
const ssePayload = {
  data: { type: 'FeatureCollection', features: [{
    type: 'Feature', properties: { name: 'Punto de referencia' },
    geometry: { type: 'Point', coordinates: [-0.37, 39.48] },
  }] },
}
const testStyle = { version: 8, sources: {}, layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#f3f5f8' } }] }
const sdk = (id, version = '1.0.0') => path.join(artifacts, id, version)
let opened = 0
let closed = 0
let closedStyles = 0
const json = (res, value) => res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(value))
const run = (...args) => execFileSync(process.execPath, args, {
  stdio: 'inherit', env: { ...process.env, PV_UPSTREAM_FRONTEND: path.resolve('frontend') },
})
const sourceHash = async () => {
  const hash = createHash('sha256')
  const core = (await readdir(path.join(dist, 'assets'), { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name)).sort()
  for (const file of [path.join(dist, 'index.html'), ...core]) hash.update(await readFile(file))
  return hash.digest('hex')
}
const compose = (version) => run('extensions/compose.mjs', dist, '--policy', path.join(working, 'policy.json'),
  sdk('municipalities', version), ...['catalog', 'charts', 'visualization', 'maps'].map((id) => sdk(id)))

const server = createServer(async (req, res) => {
  const origin = `http://${req.headers.host}`
  const { pathname } = new URL(req.url, origin)
  if (pathname === '/setup.json') return json(res, { apiBaseUrl: `${origin}/api` })
  if (pathname === '/api/auth/refresh-token') return json(res, { message: '300000' })
  if (pathname === '/api/getUser') return json(res, {
    sub: 'poc-admin', preferred_username: 'admin', name: 'Admin P&V', roles: ['Admin'], permissions: [],
  })
  if (pathname === '/api/getTools') return json(res, { groups: [] })
  if (pathname === '/api/cookies') return json(res, [{ id: 'essential', name: 'Essential' }])
  if (pathname === '/api/cookies/cookiePolicy/poc-admin') return json(res, [{ cookie_id: 'essential' }])
  if (pathname === '/api/municipalities') return json(res, {
    data: [city], pagination: { total: 1, totalPages: 1, page: 1, pageSize: 10 },
  })
  if (pathname === '/api/municipalities/a') return json(res, city)
  if (pathname === '/api/maps/map-a') return json(res, map)
  if (pathname === '/api/dataLayers/style-a/updateLayer') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' })
    res.on('close', () => { closedStyles += 1 })
    res.write(`data: ${JSON.stringify({ data: testStyle })}\n\n`)
    return
  }
  if (pathname === '/api/dataLayers/layer-a/updateLayer') {
    opened += 1
    res.on('close', () => { closed += 1 })
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' })
    res.write(`data: ${JSON.stringify(ssePayload)}\n\n`)
    return
  }
  if (pathname.startsWith('/api/')) return json(res, [])
  let file = path.join(dist, pathname)
  if (!file.startsWith(`${dist}/`)) return res.writeHead(404).end()
  if (!(await stat(file).catch(() => undefined))?.isFile()) {
    if (path.extname(pathname) || pathname.startsWith('/extensions/')) return res.writeHead(404).end()
    file = path.join(dist, 'index.html')
  }
  const mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }
  const body = await readFile(file)
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream' }).end(body)
})

let browser
let page
const pageErrors = []
try {
  await cp('frontend/dist', dist, { recursive: true })
  await writeFile(path.join(working, 'policy.json'), JSON.stringify({ visualization: ['a'] }))
  run('extensions/build.mjs', 'extensions/municipalities', artifacts)
  run('extensions/build.mjs', 'extensions/municipalities', artifacts, '1.0.1')
  for (const id of ['catalog', 'charts', 'visualization', 'maps']) {
    run('extensions/build.mjs', `extensions/${id}`, artifacts)
  }
  const core = await sourceHash()
  assert.notDeepEqual(await readFile(path.join(sdk('municipalities'), 'module.js')),
    await readFile(path.join(sdk('municipalities', '1.0.1'), 'module.js')))
  compose('1.0.0')
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const base = `http://127.0.0.1:${server.address().port}`
  browser = await chromium.launch({
    ...(process.env.PV_CHROME ? { executablePath: process.env.PV_CHROME } : {}),
    args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader'],
  })
  page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') console.error('Chromium:', message.text()) })
  page.setDefaultTimeout(12000)
  await page.route(defaultStyle, (route) => route.fulfill({ json: testStyle }))
  for (const version of ['1.0.0', '1.0.1', '1.0.0']) {
    compose(version)
    const artifact = page.waitForResponse(`**/extensions/municipalities/${version}/module.js`)
    await page.goto(`${base}/municipalities?auth=true`)
    await page.getByText(city.name, { exact: true }).waitFor()
    assert.equal((await artifact).status(), 200)
    assert.equal(await sourceHash(), core)
  }
  console.log(`Municipalities: 1.0.0 → 1.0.1 → 1.0.0 con el mismo Core (${core}).`)
  await page.goto(`${base}/maps_visualisation/map-a?municipality=a`)
  await page.locator('.maplibregl-canvas').waitFor()
  for (let attempt = 0; opened === 0 && attempt < 40; attempt += 1) await delay(100)
  assert.ok(opened > 0, 'The map should fetch a live SSE layer')
  for (let attempt = 0; closedStyles === 0 && attempt < 40; attempt += 1) await delay(100)
  assert.ok(closedStyles > 0, 'The map should release the style stream after receiving the style')
  await page.evaluate(() => {
    history.pushState(history.state, '', '?municipality=b')
    window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }))
  })
  await page.waitForURL('**/not-found')
  await page.locator('.maplibregl-canvas').waitFor({ state: 'detached' })
  for (let attempt = 0; closed < opened && attempt < 40; attempt += 1) await delay(100)
  assert.equal(closed, opened, 'Every map subscription must close on scope change')
  assert.deepEqual(pageErrors, [])
  console.log('Maps y Visualización: el SSE de estilo se cierra tras leer el estilo y se cierra el SSE de datos al cambiar de municipio.')
} catch (error) {
  if (page) console.error({ page: page.url(), pageErrors, body: (await page.locator('body').innerText()).slice(0, 1000) })
  throw error
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
  await rm(working, { recursive: true, force: true })
}
