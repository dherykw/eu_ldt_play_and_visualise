// SPDX-License-Identifier: EUPL-1.2
import Plots from '@pv-upstream/pages/Plots/Plots'

declare const __PV_MODULE_VERSION__: string
export default {
  id: 'charts', version: __PV_MODULE_VERSION__,
  routes: { '/dataLayers/:dataLayerId/plots': Plots },
}
