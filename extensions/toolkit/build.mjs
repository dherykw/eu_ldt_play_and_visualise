#!/usr/bin/env node
// SPDX-License-Identifier: EUPL-1.2
import { build } from 'vite'
import { digestsOf } from './artifact.mjs'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { peers } from './peers.mjs'
import { nativePeers } from './native-peers.mjs'

const [directory, output, release] = process.argv.slice(2)
if (!directory || !output) throw new Error('Usage: node extensions/build.mjs SOURCE OUTPUT [VERSION]')

const root = path.resolve(directory)
const metadata = JSON.parse(await readFile(path.join(root, 'manifest.json'), 'utf8'))
const native = (await readdir(root)).includes('native.json')
  ? JSON.parse(await readFile(path.join(root, 'native.json'), 'utf8'))
  : null
const upstream = process.env.PV_UPSTREAM_FRONTEND
const nativeSource = upstream && path.resolve(upstream, 'src')
if (native && !nativeSource) throw new Error('Set PV_UPSTREAM_FRONTEND to the compatible frontend workspace')
const nativePaths = new Map(Object.entries(nativePeers).map(([file, name]) =>
  [nativeSource && path.join(nativeSource, file), `@pv-private/${name}`]))
const browserPeers = {
  ...peers,
  ...(native ? Object.fromEntries(Object.values(nativePeers).map((name) => [`@pv-private/${name}`, name])) : {}),
}

function nativeBoundary() {
  const redirects = new Map(Object.entries(native.replacements ?? {}).map(([file, replacement]) =>
    [path.join(nativeSource, file), path.join(root, replacement)]))
  return {
    name: 'pv-native-upstream',
    enforce: 'pre',
    async resolveId(id, importer, options) {
      if (id.startsWith('@pv-upstream/')) {
        return this.resolve(path.join(nativeSource, id.slice('@pv-upstream/'.length)), importer,
          { ...options, skipSelf: true })
      }
      if (!importer?.startsWith(nativeSource + path.sep) || !id.startsWith('.')) return null
      const resolved = await this.resolve(id, importer, { ...options, skipSelf: true })
      if (!resolved) return null
      if (nativePaths.has(resolved.id)) return { id: nativePaths.get(resolved.id), external: true }
      return redirects.get(resolved.id) ?? resolved
    },
  }
}

const serverVersion = metadata.version
metadata.version = release ?? metadata.version
if (!/^[a-z][a-z0-9-]*$/.test(metadata.id) || !/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(metadata.version)) {
  throw new Error('Invalid artifact name or version')
}
const outDir = path.resolve(output, metadata.id, metadata.version)
const entry = (await readdir(root)).find((name) => name === 'index.ts' || name === 'index.tsx')
if (!entry) throw new Error(`Missing module entry in ${root}`)

await build({
  configFile: false,
  root,
  base: './',
  plugins: native ? [nativeBoundary()] : [],
  build: {
    target: 'es2022',
    outDir,
    emptyOutDir: false,
    minify: true,
    lib: { entry: path.join(root, entry), formats: ['es'], fileName: () => 'module.js', cssFileName: 'module' },
    rollupOptions: {
      external: Object.keys(browserPeers),
      onwarn(warning, warn) {
        if (warning.code !== 'MODULE_LEVEL_DIRECTIVE') warn(warning)
      },
      output: { paths: (id) => `/assets/pv-peer/${browserPeers[id]}.js` },
    },
  },
  esbuild: { jsx: 'automatic' },
  define: { 'process.env.NODE_ENV': JSON.stringify('production'), __PV_MODULE_VERSION__: JSON.stringify(metadata.version) },
})

if ((await readdir(root)).includes('server.mjs')) {
  await build({
    configFile: false,
    root,
    build: {
      target: 'node22', outDir, emptyOutDir: false, minify: false,
      lib: { entry: path.join(root, 'server.mjs'), formats: ['es'], fileName: () => 'server.mjs' },
    },
    define: { __PV_MODULE_VERSION__: JSON.stringify(serverVersion) },
  });
  metadata.server = 'server.mjs';
  metadata.serverVersion = serverVersion;
}

metadata.entry = `/extensions/${metadata.id}/${metadata.version}/module.js`
metadata.files = await digestsOf(outDir)
if (metadata.files['module.css']) metadata.style = `/extensions/${metadata.id}/${metadata.version}/module.css`
await writeFile(path.join(outDir, 'artifact.json'), JSON.stringify(metadata, null, 2) + '\n')
