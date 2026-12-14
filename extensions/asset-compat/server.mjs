// SPDX-License-Identifier: EUPL-1.2
export const id = 'asset-compat';
export const version = __PV_MODULE_VERSION__;

export async function register(server, host) {
  await host.upstream.assets(server);
}
