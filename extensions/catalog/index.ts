// SPDX-License-Identifier: EUPL-1.2
import DataLayers from '@pv-upstream/pages/DataLayers/DataLayers'
import DataSources from '@pv-upstream/pages/DataSources/DataSources'

declare const __PV_MODULE_VERSION__: string
export default {
  id: 'catalog', version: __PV_MODULE_VERSION__,
  routes: { '/datasources': DataSources, '/dataLayers': DataLayers },
}
