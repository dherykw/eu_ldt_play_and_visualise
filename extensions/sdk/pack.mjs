// SPDX-License-Identifier: EUPL-1.2
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { run } from '../local/processes.mjs';

const output = path.resolve(process.argv[2] ?? '.artifacts/sdk');
const workspace = new URL('../..', import.meta.url);
const { packages } = JSON.parse(await readFile(new URL('package-lock.json', workspace), 'utf8'));
const names = [
  '@emotion/react', '@emotion/styled', '@mui/icons-material', '@mui/material', '@mui/system',
  '@mui/x-data-grid', '@types/geojson', '@types/mapbox-gl', '@types/react', '@types/react-dom', 'i18next',
  'maplibre-gl', 'react', 'react-dom', 'react-hook-form', 'react-i18next', 'react-map-gl', 'react-router-dom',
];
const dependencies = Object.fromEntries(names.map((name) => {
  const pkg = packages[`frontend/node_modules/${name}`] ?? packages[`node_modules/${name}`];
  if (!pkg?.version) throw new Error(`SDK dependency is missing from the lock file: ${name}`);
  return [name, pkg.version];
}));
const temporary = await mkdtemp(path.join(tmpdir(), 'pv-sdk-'));
const types = path.join(temporary, 'types');
try {
  await run(process.execPath, [
    new URL('frontend/node_modules/typescript/bin/tsc', workspace).pathname,
    '-p', new URL('extensions/sdk/tsconfig.json', workspace).pathname, '--outDir', types,
  ]);
  const sharedTypes = path.join(types, 'shared');
  const sharedDist = new URL('shared/dist/', workspace).pathname;
  await cp(sharedDist, sharedTypes, { recursive: true,
    filter: async (from) => !path.extname(from) || from.endsWith('.d.ts') });
  const emitted = await readdir(types, { recursive: true, withFileTypes: true });
  for (const entry of emitted) {
    if (!entry.isFile() || !entry.name.endsWith('.d.ts')) continue;
    const file = path.join(entry.parentPath, entry.name);
    const original = await readFile(file, 'utf8');
    if (!original.includes('@ldt-pv/shared')) continue;
    const relative = path.relative(entry.parentPath, path.join(sharedTypes, 'index.js')).split(path.sep).join('/');
    const specifier = relative.startsWith('.') ? relative : './' + relative;
    await writeFile(file, original.replace(/(['"])@ldt-pv\/shared\1/g, `'${specifier}'`));
  }
  await cp(new URL('frontend/src/theme/mui.d.ts', workspace), path.join(types, 'theme/mui.d.ts'));
  await writeFile(path.join(types, 'index.d.ts'),
    '/// <reference path="./theme/mui.d.ts" />\nexport * from "./extensions/host";\n');
  await cp(new URL('LICENSE', workspace), path.join(temporary, 'LICENSE'));
  await writeFile(path.join(temporary, 'package.json'), JSON.stringify({
    name: '@ldt-pv/extension-host', version: '0.1.0', license: 'EUPL-1.2', type: 'module',
    types: './types/index.d.ts', exports: { '.': { types: './types/index.d.ts' } },
    files: ['types', 'LICENSE'], dependencies,
  }, null, 2));
  await mkdir(output, { recursive: true });
  await run('npm', ['pack', temporary, '--pack-destination', output, '--ignore-scripts', '--cache', path.join(temporary, '.npm-cache')], { cwd: workspace.pathname });
} finally {
  await rm(temporary, { recursive: true, force: true });
}
