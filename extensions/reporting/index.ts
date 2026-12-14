// SPDX-License-Identifier: EUPL-1.2
import Instances from '@pv-upstream/pages/Instances/Instances'
import Reports from '@pv-upstream/pages/Report/Reports'

declare const __PV_MODULE_VERSION__: string
export default {
  id: 'reporting', version: __PV_MODULE_VERSION__,
  routes: {
    '/reports': Reports,
    '/maps_visualisation/:mapId/reports': Reports,
    '/reports/:reportId/instances': Instances,
    '/maps_visualisation/:mapId/reports/:reportId/instances': Instances,
  },
}
