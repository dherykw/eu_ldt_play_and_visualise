// SPDX-License-Identifier: EUPL-1.2
import type { CSSProperties, RefObject } from 'react'
import type { GeoJsonProperties } from 'geojson'
import type { LayerProps, MapRef, StyleSpecification } from 'react-map-gl/maplibre'
import type { MapInitialViewState, MapLibreErrorMessage, MapPosition, MapSource } from '../components/Maps/maps.interfaces'

// Compatibility exports for functionality extracted from PV-1.0.0.
export { BREADCRUMBS } from '../config/routes.const'
export { MAX_LENGTH_FIELDS } from '../config/config.const'
export { IFilterOperator } from '../config/interfaces'
export type { IFilter } from '../config/interfaces'
export { CrudPageManager } from '../crud/CrudPageManager'
export type { ListActions } from '../crud/CrudView'
export { ApiServiceContext, useApiService } from '../context/ApiServiceContext'
export { default as useValidateUnique } from '../hooks/useValidateUnique'
export { default as useMapData } from '../hooks/useMapData'
export type { IApiService } from '../services/api/IApiService'
export type { MunicipalitiesModel } from '../models/municipalities.model'
export type { MapsModel } from '../models/maps.model'
export { default as AppliedFilterChip } from '../components/Filters/AppliedFilterChip'
export { default as FilterPanel } from '../components/Filters/FilterPanel'
export { default as FilterPanelActions } from '../components/Filters/FilterPanelActions'
export { default as FilterPanelContent } from '../components/Filters/FilterPanelContent'
export { default as FilterSection } from '../components/Filters/FilterSection'
export { useFilterPanel } from '../components/Filters/useFilterPanel'
export * from '../assets/styles/ComponentStyles'
export { default as FormHeader } from '../components/Forms/FormHeader'
export type { FormComponentRenderProps } from '../components/Forms/FormManager'
export { default as PVNumberField } from '../components/Forms/PVNumberField'
export { default as PVTextField } from '../components/Forms/PVTextField'
export { default as UnsavedChangesGuard } from '../components/Forms/UnsavedChangesGuard'
export { default as isLessThan } from '../components/Forms/validations/isLessThan'
export { isValidNumber } from '../components/Forms/validations/isValidNumber'
export { default as usePairedValidation } from '../components/Forms/validations/usePairedValidation'
export { createUniqueNameValidator } from '../components/Forms/validations/useUniqueNameValidator'
export { default as PVActionsMenu, createDefaultPVActions } from '../components/PVDataGrid/PVActionsMenu'
export { default as GenericDataGrid } from '../components/PVDataGrid/PVDataGrid'
export { renderCellWithEllipsis } from '../utils/ellipsis.utils'
export {
  computeTopToBottomOrder,
  mapLayerConfigToLayerProps,
  getProcessedMapSource,
} from '../utils/mapUtils'
export { getMapLibreErrorDetails } from '../utils/mapLibreErrorsManager'
export type {
  LayerConfig, LayerWithBefore, LayerWithOrdering, MapInitialViewState,
  MapLibreErrorMessage, MapPosition, MapSource,
} from '../components/Maps/maps.interfaces'

export interface MapViewProps {
  readonly sources: MapSource[];
  readonly layers: LayerProps[];
  readonly interactiveLayers: string[];
  readonly initialViewState: MapInitialViewState;
  readonly mapStyleData: StyleSpecification | undefined;
  readonly style: CSSProperties;
  readonly maxPitch: number;
  readonly mapRef: RefObject<MapRef | null>;
  readonly onMapError: (error: MapLibreErrorMessage) => void;
  readonly isLoadingMapData: boolean;
  readonly onFeatureClick?: (properties: GeoJsonProperties | null) => void;
  readonly combineBoundary: MapPosition;
}
