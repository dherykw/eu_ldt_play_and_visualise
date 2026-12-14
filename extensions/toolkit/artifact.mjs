// SPDX-License-Identifier: EUPL-1.2
import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'

export async function digestsOf(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = entries.filter(({ name }) => name !== 'artifact.json')
  if (files.some((file) => !file.isFile()) || !files.some(({ name }) => name === 'module.js')) {
    throw new Error(`Invalid artifact directory: ${directory}`)
  }
  return Object.fromEntries(await Promise.all(files.sort((a, b) => a.name.localeCompare(b.name)).map(async ({ name }) => {
    const bytes = await readFile(path.join(directory, name))
    return [name, createHash('sha256').update(bytes).digest('hex')]
  })))
}
