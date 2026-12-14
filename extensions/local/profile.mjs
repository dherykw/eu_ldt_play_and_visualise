// SPDX-License-Identifier: EUPL-1.2
const maps = ['municipalities', 'visualization', 'catalog', 'charts', 'maps'];
const profiles = {
  full: [...maps, 'reporting', 'asset-compat'],
  municipalities: ['municipalities'],
  catalog: ['catalog'],
  charts: ['catalog', 'charts'],
  maps,
  empty: [],
};

export function deploymentFor(name) {
  if (!Object.hasOwn(profiles, name)) throw new Error(`Unknown profile: ${name}`);
  return [...profiles[name]];
}

export function backendModules(artifacts) {
  return artifacts.filter(({ server }) => server === 'server.mjs');
}

export function devVersion(base, digest) {
  if (!/^\d+\.\d+\.\d+$/.test(base) || !/^[a-f0-9]{64}$/.test(digest)) {
    throw new Error('Expected a stable version and a source SHA-256');
  }
  return `${base}-dev.${digest.slice(0, 20)}`;
}
