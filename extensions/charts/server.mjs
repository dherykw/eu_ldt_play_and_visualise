// SPDX-License-Identifier: EUPL-1.2
export const id = 'charts';
export const version = __PV_MODULE_VERSION__;

export async function register(server, host) {
  await host.upstream.charts(server);
}
