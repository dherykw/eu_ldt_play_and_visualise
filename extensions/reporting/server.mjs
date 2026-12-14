// SPDX-License-Identifier: EUPL-1.2
export const id = 'reporting';
export const version = __PV_MODULE_VERSION__;

export async function register(server, host, deployment) {
  await host.upstream.reports(server);
  await host.upstream.instances(server);
  await host.upstream.instanceFile(server);
  if (deployment?.municipalities?.length !== 0) {
    server.addHook('onReady', () => host.reporting.start(deployment?.municipalities));
    server.addHook('onClose', host.reporting.stop);
  }
}
