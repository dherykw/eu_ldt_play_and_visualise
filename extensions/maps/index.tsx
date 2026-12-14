// SPDX-License-Identifier: EUPL-1.2
import type { ComponentType } from 'react'
import { Navigate, useLocation, useParams } from 'react-router-dom'
import type { MapViewProps } from '@ldt-pv/extension-host'
import { BatchExecutionsProvider } from '@pv-upstream/components/PVBatchGeneral/BatchExecutionsContext'
import { BatchPlotProvider } from '@pv-upstream/components/PVBatchGeneral/BatchPlotContext'
import { ReadOnlyProvider } from '@pv-upstream/context/ReadOnlyContext'
import Maps from '@pv-upstream/pages/Maps/Maps'
import { VisualizationView } from './VisualizationMapView'

type RouteProps = { readonly services: Readonly<Record<string, unknown>> }

function MapsPage({ services, embedded }: RouteProps & { readonly embedded: boolean }) {
  const { id } = useParams()
  const { MapView } = services.visualization as { MapView: ComponentType<MapViewProps> }
  return (
    <VisualizationView.Provider value={MapView}>
      <ReadOnlyProvider isEmbedded={embedded} key={id ?? 'catalogue'}>
        <BatchExecutionsProvider>
          <BatchPlotProvider>
            <Maps />
          </BatchPlotProvider>
        </BatchExecutionsProvider>
      </ReadOnlyProvider>
    </VisualizationView.Provider>
  )
}

function CatalogueRedirect() {
  const { search } = useLocation()
  return <Navigate to={{ pathname: '/maps_visualisation', search }} replace />
}

declare const __PV_MODULE_VERSION__: string
export default {
  id: 'maps', version: __PV_MODULE_VERSION__,
  routes: {
    '/maps_visualisation': (props: RouteProps) => <MapsPage {...props} embedded={false} />,
    '/maps_visualisation/:id': (props: RouteProps) => <MapsPage {...props} embedded={false} />,
    '/embed/maps_visualisation/:id': (props: RouteProps) => <MapsPage {...props} embedded />,
    '/maps': CatalogueRedirect,
  },
}
