// SPDX-License-Identifier: EUPL-1.2
export const id = 'catalog';
export const version = __PV_MODULE_VERSION__;

export async function register(server, host) {
  await host.upstream.sources(server);
  await host.upstream.layers(server);
  await host.upstream.notifications(server);
  server.addHook('onReady', host.catalog.start);
  server.addHook('onClose', host.catalog.stop);
}
