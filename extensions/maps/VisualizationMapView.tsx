// SPDX-License-Identifier: EUPL-1.2
import { createContext, useContext, type ComponentType } from 'react'
import type { MapViewProps } from '@ldt-pv/extension-host'

export const VisualizationView = createContext<ComponentType<MapViewProps> | null>(null)

export default function VisualizationMapView(props: MapViewProps) {
  const View = useContext(VisualizationView)
  if (!View) throw new Error('The visualization service did not supply MapView')
  return <View {...props} />
}
