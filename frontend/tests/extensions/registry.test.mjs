import test from 'node:test'
import assert from 'node:assert/strict'
import { parseDeployment, modulesFor, loadRoute } from '../../src/extensions/registry.ts'

const scope = (id, fields = {}) => ({ id, version: '1.0.0', sdk: 1, entry: '/extensions/' + id + '/1.0.0/module.js', ...fields })

test('rejects a foreign artifact URL and incompatible SDK', () => {
  for (const fields of [{ entry: '//remote.test/module.js' }, { sdk: 2 }]) {
    assert.throws(() => parseDeployment({ modules: [scope('maps', fields)] }))
  }
})

test('filters the provider and its dependents together when switching municipality', () => {
  const visual = scope('visualization', { municipalities: ['a'] })
  const maps = scope('maps', { requires: ['visualization'], routes: [{ path: '/maps_visualisation/:id', access: 'public' }] })
  const manifest = parseDeployment({ modules: [maps, visual] })
  assert.deepEqual(modulesFor(manifest, 'b'), [])
  assert.deepEqual(modulesFor(manifest, 'a').map(({ id }) => id), ['visualization', 'maps'])
})

test('rejects cycles and duplicate routes', () => {
  assert.throws(() => parseDeployment({ modules: [scope('a', { requires: ['b'] }), scope('b', { requires: ['a'] })] }))
  const routes = [{ path: '/municipalities', access: 'authenticated' }]
  assert.throws(() => parseDeployment({ modules: [scope('a', { routes }), scope('b', { routes })] }))
})

test('loads only the selected module and its service implementations', async () => {
  const modules = parseDeployment({ modules: [
    scope('municipalities'), scope('visualization'), scope('catalog'),
    scope('maps', { requires: ['visualization', 'catalog'], uses: ['visualization'] }),
  ] })
  const loaded = []
  const page = () => null
  const importer = async (entry) => {
    const id = entry.split('/')[2]
    loaded.push(id)
    return { default: { id, version: '1.0.0', routes: { '/maps_visualisation/:id': page } } }
  }
  const route = await loadRoute('maps', '/maps_visualisation/:id', modules, importer)
  assert.equal(route.Page, page)
  assert.deepEqual(loaded, ['visualization', 'maps'])
  assert.deepEqual(Object.keys(route.services), ['visualization'])
})


test('accepts a versioned stylesheet and embedded route, rejecting foreign styles or undeclared services', () => {
  const routes = [{ path: '/embed/maps_visualisation/:id', access: 'public', layout: 'embedded' }]
  const style = '/extensions/maps/1.0.0/module.css'
  const [maps] = parseDeployment({ modules: [scope('maps', { routes, style })] })
  assert.equal(maps.routes[0].layout, 'embedded')
  assert.equal(maps.style, style)
  for (const fields of [{ style: '//remote.test/module.css' }, { uses: ['catalog'] }]) {
    assert.throws(() => parseDeployment({ modules: [scope('maps', fields)] }))
  }
})
