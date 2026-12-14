// SPDX-License-Identifier: EUPL-1.2
import Assets from '@pv-upstream/pages/Assets/Assets'
import LogRevision from '@pv-upstream/pages/LogRevision/LogRevision'

declare const __PV_MODULE_VERSION__: string
export default {
  id: 'asset-compat', version: __PV_MODULE_VERSION__,
  routes: { '/assets': Assets, '/log-revision': LogRevision },
}
