// SPDX-License-Identifier: EUPL-1.2
import { deepStrictEqual } from 'node:assert'
import { cp, link, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { digestsOf } from './toolkit/artifact.mjs'
import { parseDeployment } from '../frontend/src/extensions/registry.ts'

const [destination, ...args] = process.argv.slice(2)
if (!destination) throw new Error('Usage: node extensions/compose.mjs CORE_DIST [--policy POLICY] [ARTIFACT_DIR...]')
const policyPath = args[0] === '--policy' ? args[1] : undefined
if (args[0] === '--policy' && !policyPath) throw new Error('Missing policy path')
const policy = policyPath ? JSON.parse(await readFile(policyPath, 'utf8')) : {}
const artifacts = policyPath ? args.slice(2) : args
const root = path.resolve(destination, 'extensions')
const serverRoot = path.resolve(destination + '-server')
const modules = await Promise.all(artifacts.map(async (directory) => {
  const metadata = JSON.parse(await readFile(path.join(directory, 'artifact.json'), 'utf8'))
  if (metadata.server !== undefined && metadata.server !== 'server.mjs') {
    throw new Error(`Invalid backend entry in ${directory}`)
  }
  deepStrictEqual(await digestsOf(directory), metadata.files, `Invalid digest in ${directory}`)
  return { ...metadata, municipalities: policy[metadata.id] }
}))
parseDeployment({ modules })
await mkdir(root, { recursive: true })
for (const [index, artifact] of modules.entries()) {
  const family = path.join(root, artifact.id)
  const target = path.join(family, artifact.version)
  await mkdir(family, { recursive: true })
  const stage = await mkdtemp(path.join(family, '.stage-'))
  try {
    const server = artifact.server;
    const files = Object.fromEntries(Object.entries(artifact.files).filter(([name]) => name !== server));
    await cp(artifacts[index], stage, {
      recursive: true, verbatimSymlinks: true,
      filter: (source) => source === artifacts[index] || path.basename(source) !== server,
    })
    deepStrictEqual(await digestsOf(stage), files)
    if (server) {
      const backendDir = path.join(serverRoot, artifact.id, artifact.version)
      await mkdir(backendDir, { recursive: true })
      const data = await readFile(path.join(artifacts[index], server))
      const target = path.join(backendDir, server)
      const temp = `${target}.${process.pid}.tmp`
      await writeFile(temp, data, { flag: 'wx' })
      try {
        try {
          await link(temp, target)
        } catch (error) {
          if (error.code !== 'EEXIST') throw error
          deepStrictEqual(await readFile(target), data, `Backend artifact already exists: ${target}`)
        }
      } finally {
        await rm(temp)
      }
    }
    try {
      await rename(stage, target)
    } catch (error) {
      if (!['EEXIST', 'ENOTEMPTY'].includes(error.code)) throw error
      deepStrictEqual(await digestsOf(target), files, `Artifact ${artifact.id}@${artifact.version} already exists with different content`)
    }
  } finally {
    await rm(stage, { recursive: true, force: true })
  }
}
const manifest = path.join(root, 'manifest.json')
const staged = `${manifest}.${process.pid}.tmp`
await writeFile(staged, JSON.stringify({ modules }, null, 2) + '\n', { flag: 'wx' })
await rename(staged, manifest)
