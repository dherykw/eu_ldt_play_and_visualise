// SPDX-License-Identifier: EUPL-1.2
import test from 'node:test'
import assert from 'node:assert/strict'
import { deploymentFor, backendModules, devVersion } from './profile.mjs'

test('Maps keeps its required providers without reporting or asset routes', () => {
  assert.deepEqual(deploymentFor('maps'), ['municipalities', 'visualization', 'catalog', 'charts', 'maps'])
  assert.deepEqual(deploymentFor('charts'), ['catalog', 'charts'])
  assert.deepEqual(deploymentFor('catalog'), ['catalog'])
})

test('the full profile contains all native modules and filters backend artifacts by entry', () => {
  assert.deepEqual(deploymentFor('full'), [
    'municipalities', 'visualization', 'catalog', 'charts', 'maps', 'reporting', 'asset-compat',
  ])
  const server = { id: 'reporting', server: 'server.mjs' }
  assert.deepEqual(backendModules([{ id: 'visualization' }, server]), [server])
  assert.throws(() => deploymentFor('unknown'), /Unknown profile/)
})

test('watch releases are immutable and change only when content changes', () => {
  assert.match(devVersion('1.0.0', 'a'.repeat(64)), /^1\.0\.0-dev\.[a-f0-9]+$/)
  assert.notEqual(devVersion('1.0.0', 'a'.repeat(64)), devVersion('1.0.0', 'b'.repeat(64)))
  assert.equal(devVersion('1.0.0', 'a'.repeat(64)), devVersion('1.0.0', 'a'.repeat(64)))
})
