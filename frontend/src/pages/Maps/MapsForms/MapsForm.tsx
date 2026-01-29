// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { Box } from '@mui/material';
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SubmitHandler, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { MapRef } from 'react-map-gl/maplibre';
import { useNavigate } from 'react-router-dom';
import '../../../assets/styles/components.scss';
import { FormComponentRenderProps } from '../../../components/Forms/FormManager';
import PVConfirmDeleteWrapper from '../../../components/Forms/PVConfirmDeleteWrapper';
import { getIdFromObjectOrString } from '../../../components/Forms/utils/formUtils';
import { createUniqueNameValidator } from '../../../components/Forms/validations/useUniqueNameValidator';
import {
  LayerConfig,
  MapError,
  MapStyleInfo,
  MapTrackingState,
} from '../../../components/Maps/maps.interfaces';
import MapSummary from '../../../components/MapSummary/MapSummary';
import PVDialog, { ButtonConfig } from '../../../components/PVDialog/PVDialog';
import { MAP_MODES } from '../../../config/config.const';
import { APP_ROUTES } from '../../../config/routes.const';
import { ApiServiceContext } from '../../../context/ApiServiceContext';
import { useReadOnly } from '../../../context/ReadOnlyContext';
import { useValidateUnique } from '../../../hooks/useValidateUnique';
import {
  LayerFormData,
  MapLayer,
  MapPlot,
  MapsFormData,
  MapsModel,
  PlotFormData,
} from '../../../models/maps.model';
import { GeographicalBoundary, MunicipalitiesModel } from '../../../models/municipalities.model';
import { PlotsModel } from '../../../models/plots.model';
import { CustomError, IApiService } from '../../../services/api/IApiService';
import { IMapLayerDependencies, IMapPlotDependencies } from '../../../types/dependencies.types';
import { sortByBeforeKey, withBeforeKeysFromOrder } from '../../../utils/layerOrder';
import { calculateBoundaryFromPoint, combineBoundaries } from '../../../utils/mapBoundaries';
import { applyResolutionMultiplier, calculateBaseDimensions } from '../../../utils/mapExportUtils';
import {
  deleteMapLayer,
  editMapLayer,
  handleActualLayerSubmit,
  toBool,
  toggleMapLayerVisibility,
  validateLayerKey,
  validateLayerName,
} from '../../../utils/mapLayerUtils';
import {
  deleteMapPlot,
  editMapPlot,
  handleActualPlotSubmit,
  toggleMapPlotVisibility,
} from '../../../utils/mapPlotsUtils';
import {
  DATA_TYPE,
  MapsExportFormData,
  RATIO_TYPE,
  RESOLUTION_TYPE,
} from '../../../utils/mapsExportConst';
import { handleReorderLayers } from '../../../utils/mapUtils';
import MapsExport from '../MapsExport/MapsExport';
import MapsFormLayer from './layers/MapsFormLayer';
import MapsFormGeneral from './MapsFormGeneral';
import MapsFormLayout from './MapsFormLayout/MapsFormLayout';
import MapsFormPlot from './MapsFormPlot';
import MapsFormToolbar from './MapsFormToolbar';
import type { MapsFormVisualizationProps } from './MapsFormVisualization';
import MapsFormVisualization from './MapsFormVisualization';

interface MapsFormProps {
  readonly initialData?: Partial<MapsFormData>;
  readonly onSubmit: SubmitHandler<MapsFormData>;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly onChange?: (formData: MapsFormData) => void;
  readonly onMapStyleData: (mapStyleInfo: MapStyleInfo) => void;
  readonly mapStyleInfo: MapStyleInfo;
}

function MapsForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
  onMapStyleData,
  mapStyleInfo,
}: MapsFormProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    layers: true,
    plots: true,
  });
  const apiService: IApiService = useContext(ApiServiceContext)!;
  const isEditContext: boolean = !!initialData && 'name' in initialData;
  const mapRef = useRef<MapRef | null>(null);
  const [mapErrorsFromController, setMapErrorsFromController] = useState<MapError[]>([]);

  const { isReadOnly } = useReadOnly();
  const [isSidebarOpen, setIsSidebarOpen] = useState(!isReadOnly);
  const [currentMapMode, setCurrentMapMode] = useState(MAP_MODES.TWO_D_VIEW);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<CustomError | null>(null);

  const navigate = useNavigate();

  const [properties, setProperties] = useState<Record<string, unknown> | undefined>(undefined);

  const handleFeatureClick = (featureProperties: GeoJSON.GeoJsonProperties | null) => {
    setProperties(featureProperties ?? undefined);
  };

  const { validator, isValidating } = useValidateUnique<MapsModel>({
    apiService,
    resourceName: 'maps',
    fieldName: 'name',
    initialValue: initialData?.name,
    isEditContext,
  });

  const {
    control,
    handleSubmit,
    reset,
    watch,
    getValues,
    setValue,
    trigger,
    formState: { isSubmitting, dirtyFields },
  } = useForm<MapsFormData>({
    mode: 'onBlur',
    defaultValues: {
      name: initialData?.name ?? '',
      description: initialData?.description ?? '',
      map_image: initialData?.map_image ?? '',
      scope: initialData?.scope ?? 'PRIVATE',
      style_url: initialData?.style_url ?? undefined,
      layers: initialData?.layers ?? [],
      plots: initialData?.plots ?? [],
      municipalities: initialData?.municipalities?.map((m) => getIdFromObjectOrString(m)) ?? [],
    },
  });

  const handleValidateBeforeSave = async (): Promise<boolean> => {
    const isValid = await trigger();
    return isValid;
  };

  const {
    control: layerControl,
    handleSubmit: handleLayerSubmit,
    reset: resetLayerForm,
  } = useForm<LayerFormData>({
    mode: 'onBlur',
    defaultValues: {
      id: '',
      configuration: {
        name: '',
      },
    },
  });

  const {
    control: plotControl,
    handleSubmit: handlePlotSubmit,
    reset: resetPlotForm,
    formState: { dirtyFields: plotDirtyFields, isValid: isPlotFormValid },
  } = useForm<PlotFormData>({
    mode: 'onChange',
    reValidateMode: 'onBlur',
    defaultValues: {
      id: '',
      configuration: {},
    },
  });

  const { fields: layerFields, update: updateLayer } = useFieldArray({
    control,
    name: 'layers',
    keyName: 'rhfId',
  });

  const { fields: plotFields, update: updatePlot } = useFieldArray({
    control,
    name: 'plots',
    keyName: 'rhfId',
  });

  const validateName = createUniqueNameValidator(
    validator,
    t(`${TRANSLATION_PREFIX}.errors.nameExists`),
    t('common.apiError'),
  );

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const currentStyle = useWatch({
    control,
    name: 'style_url',
  });

  const mapStyle = currentStyle ?? undefined;

  const [showLayerForm, setShowLayerForm] = useState(false);

  const [showPlotForm, setShowPlotForm] = useState(false);

  const [editLayerIndex, setEditLayerIndex] = useState<number | null>(null);

  const [editPlotIndex, setEditPlotIndex] = useState<number | null>(null);

  const onShowCancel = () => {
    navigate(APP_ROUTES.MAPS_VISUALISATION);
  };

  const handleMapControllerErrors = useCallback(
    (errors: MapError[]) => {
      setMapErrorsFromController(errors);
    },
    [setMapErrorsFromController],
  );

  useEffect(() => {
    const subscription = watch((value) => {
      if (onChange) {
        onChange(value as MapsFormData);
      }
    });
    return () => subscription.unsubscribe();
  }, [onChange, watch]);

  useEffect(() => {
    const ordered = sortByBeforeKey(initialData?.layers ?? []);
    const normalized = withBeforeKeysFromOrder(ordered);
    reset({
      name: initialData?.name ?? '',
      description: initialData?.description ?? '',
      map_image: initialData?.map_image ?? '',
      scope: initialData?.scope ?? 'PRIVATE',
      style_url: initialData?.style_url ?? '',
      layers: normalized,
      plots: initialData?.plots ?? [],
      municipalities: initialData?.municipalities?.map((m) => getIdFromObjectOrString(m)) ?? [],
    });
  }, [initialData, reset]);

  const getEmptyLayer = (): LayerFormData => ({
    id: '',
    configuration: {
      key: '',
      name: '',
      type: '',
      color: '#000000ff',
      opacity: 100,
      visibility: true,
      interactive: false,
      beforeKey: null,
      height: 0,
      unit: 'M',
    },
  });

  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isSummaryDialogOpen, setIsSummaryDialogOpen] = useState(false);

  const handleOpenExportModal = () => {
    setIsExportModalOpen(true);
  };

  const handleCloseExportModal = () => {
    setIsExportModalOpen(false);
  };

  const handleOpenSummaryDialog = () => {
    setIsSummaryDialogOpen(true);
  };

  const handleCloseSummaryDialog = () => {
    setIsSummaryDialogOpen(false);
  };

  const handleExportSubmit = async (data: MapsExportFormData) => {
    setIsExporting(true);
    setExportError(null);

    try {
      const mapId = initialData?.id;

      let url: string;
      let fileName: string;

      if (data.format === DATA_TYPE.GEOJSON) {
        url = `/maps/${mapId}/data`;
        fileName = 'data.json';
      } else {
        // eslint-disable-next-line operator-linebreak
        const baseDimensions =
          data.width && data.height
            ? { width: data.width, height: data.height }
            : calculateBaseDimensions(data.ratio ?? RATIO_TYPE.ORIGINAL, {
                width: window.innerWidth,
                height: window.innerHeight,
              });
        const finalDimensions = applyResolutionMultiplier(
          baseDimensions,
          data.resolution ?? RESOLUTION_TYPE.ONEX,
        );

        const exportParams = {
          format: data.format.toLowerCase(),
          width: finalDimensions.width,
          height: finalDimensions.height,
          legend: data.addLegend,
        };

        const encodedExportData = JSON.stringify(exportParams);
        url = `/maps/${mapId}/image?exportData=${encodedExportData}`;
        fileName = `map-export.${exportParams.format}`;
      }
      const responseData = await apiService.request<Blob>(url, 'GET', {
        responseFormat: 'blob',
      });

      if (data.format === DATA_TYPE.GEOJSON) {
        if (!responseData.type.includes('application/json')) {
          throw new CustomError(
            `Expected application/json but received: ${responseData.type}`,
            'INVALID_FILE_TYPE',
          );
        }
      } else if (!responseData.type.startsWith('image/')) {
        throw new CustomError(
          `Expected an image but received: ${responseData.type}`,
          'INVALID_FILE_TYPE',
        );
      }

      const downloadUrl = globalThis.URL.createObjectURL(responseData);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', fileName);
      const container = document.createDocumentFragment();
      container.appendChild(link);
      link.click();

      link.remove();
      globalThis.URL.revokeObjectURL(downloadUrl);
      handleCloseExportModal();
    } catch (error) {
      let errorMessage: CustomError;
      if (error instanceof Error) {
        errorMessage = new CustomError(t('domains.maps.export.errorImage'), 'API_CALL_ERROR');
      } else {
        errorMessage = new CustomError('An unknown error occurred', 'UNKNOWN_ERROR');
      }
      setExportError(errorMessage);
    } finally {
      setIsExporting(false);
    }
  };

  const layerForm = showLayerForm ? (
    <MapsFormLayer
      onCancel={() => {
        resetLayerForm();
        setShowLayerForm(false);
        setEditLayerIndex(null);
      }}
      control={layerControl}
      onSubmit={handleLayerSubmit((layerData) =>
        // eslint-disable-next-line implicit-arrow-linebreak
        handleActualLayerSubmit(layerData, {
          getValues,
          setValue,
          editLayerIndex,
          resetLayerForm,
          setShowLayerForm,
          setEditLayerIndex,
        }),
      )}
      validateName={(value: string) => validateLayerName(value, { layerFields, editLayerIndex, t })}
      validateKey={(id, type) => validateLayerKey(id, type, editLayerIndex, { layerFields, t })}
      mapStyleInfo={mapStyleInfo}
    />
  ) : null;

  const plotForm = showPlotForm ? (
    <MapsFormPlot
      onCancel={() => {
        resetPlotForm({ id: '', configuration: {} });
        setShowPlotForm(false);
      }}
      control={plotControl}
      hasChanges={Object.keys(plotDirtyFields).length > 0}
      isValid={isPlotFormValid}
      onSubmit={handlePlotSubmit(async (plotData) => {
        let selectedPlot: PlotsModel | null = null;
        try {
          selectedPlot = await apiService.request(
            `dataLayers/${plotData.dataLayerId}/plots/${plotData.plotId}`,
            'GET',
          );
          await handleActualPlotSubmit(plotData, {
            getValues,
            setValue,
            editPlotIndex,
            resetPlotForm,
            setShowPlotForm,
            selectedPlot,
            setEditPlotIndex,
          });
        } catch (error) {
          console.error('Error getting plot:', error);
        }
      })}
      selectedPlotIds={plotFields
        .map((plot, index) =>
          typeof editPlotIndex === 'number' && index === editPlotIndex ? null : plot.id,
        )
        .filter((id): id is string => id !== null)}
    />
  ) : null;

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const mainFields: Array<keyof MapsFormData> = ['name', 'description', 'map_image', 'style_url'];
  const isFormEmpty = mainFields.every((field) => {
    const value = getValues(field);
    return value === '' || value === undefined || (Array.isArray(value) && value.length === 0);
  });
  const isDisabledByEditState: boolean = isEditContext
    ? !Object.keys(dirtyFields).length
    : isFormEmpty;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState || isValidating;

  const [itemToDelete, setItemToDelete] = useState<{
    type: 'layer' | 'plot';
    item: MapLayer | MapPlot;
    hasDependencies?: boolean;
    dependencies?: IMapLayerDependencies | IMapPlotDependencies | null;
  } | null>(null);

  const handleActualSubmit: SubmitHandler<MapsFormData> = async (formData) => {
    const updatedFormData = {
      ...formData,
      layers: (getValues('layers') ?? []).map(({ rhfId, ...rest }) => rest as MapLayer),
      plots: (getValues('plots') ?? []).map(({ ...rest }) => rest as MapPlot),
      municipalities: getValues('municipalities'),
    };
    const { map_image: image, ...payload } = updatedFormData;

    onSubmit(payload);
  };
  const [is3DEnabled, setIs3DEnabled] = useState<boolean>(false);
  const handle3DStatusChange = useCallback((enabled: boolean) => {
    setIs3DEnabled(enabled);
  }, []);
  const [isFirstPersonViewEnabled, setIsFirstPersonViewEnabled] = useState<boolean>(false);
  const handleFirstPersonViewStatusChange = useCallback((enabled: boolean) => {
    setIsFirstPersonViewEnabled(enabled);
  }, []);

  const handleEditLayer = (layer: MapLayer) => {
    editMapLayer(layer, { layerFields, setEditLayerIndex, resetLayerForm, setShowLayerForm });
  };

  const handleDeleteLayer = (layer: MapLayer) => {
    deleteMapLayer(layer, { layerFields, setValue, setIs3DEnabled });
  };

  const mapId = initialData?.id;

  const setDeleteLayer = async (layer: MapLayer) => {
    try {
      const response = await apiService.request<{
        hasDependencies: boolean;
        dependencies: IMapLayerDependencies | null;
      }>(`maps/${mapId}/check-layer-dependencies/${layer.configuration.key}`, 'GET');

      setItemToDelete({
        type: 'layer',
        item: layer,
        hasDependencies: response.hasDependencies,
        dependencies: response.dependencies,
      });
    } catch {
      setItemToDelete({ type: 'layer', item: layer });
    }
  };

  const handleToggleVisibility = (layer: MapLayer) => {
    toggleMapLayerVisibility(layer, { layerFields, updateLayer });
  };

  const handleEditPlot = (plot: MapPlot) => {
    editMapPlot(plot, {
      plotFields,
      setEditPlotIndex,
      resetPlotForm,
      setShowPlotForm,
    });
  };

  const handleDeletePlot = (plot: MapPlot) => {
    deleteMapPlot(plot, { plotFields, setValue });
  };

  const setDeletePlot = async (plot: MapPlot) => {
    try {
      const response = await apiService.request<{
        hasDependencies: boolean;
        dependencies: IMapPlotDependencies | null;
      }>(`maps/${mapId}/check-plot-dependencies/${plot.id}`, 'GET');

      setItemToDelete({
        type: 'plot',
        item: plot,
        hasDependencies: response.hasDependencies,
        dependencies: response.dependencies,
      });
    } catch {
      setItemToDelete({ type: 'plot', item: plot });
    }
  };

  const handleTogglePlotVisibility = (plot: MapPlot) => {
    toggleMapPlotVisibility(plot, { plotFields, updatePlot });
  };

  const [activeSection, setActiveSection] = useState<'map' | 'layersPlots'>('map');

  const handleClickShowMapInformation = () => setActiveSection('map');
  const handleClickShowLayersPlots = () => setActiveSection('layersPlots');

  const handleApplyCompareResult = (layersFromCompare: LayerConfig[]) => {
    // eslint-disable-next-line no-restricted-syntax
    for (const cmp of layersFromCompare) {
      const index = layerFields.findIndex((l) => l.configuration.key === cmp.configuration.key);
      if (index >= 0) {
        const current = layerFields[index];
        const newVis = toBool(cmp.configuration.visibility);
        if (current.configuration.visibility !== newVis) {
          updateLayer(index, {
            ...current,
            configuration: {
              ...current.configuration,
              visibility: newVis,
            },
          });
        }
      }
    }
  };

  const mapStyleError = useMemo(
    () => mapErrorsFromController.find((error) => error.id === 'map-style-fetch-error'),
    [mapErrorsFromController],
  );

  const sidebarContent = (
    <MapsFormGeneral
      control={control}
      validateName={validateName}
      expandedSections={expandedSections}
      onToggleSection={toggleSection}
      onAddLayer={() => {
        setShowLayerForm(true);
        resetLayerForm(getEmptyLayer());
      }}
      onAddPlot={() => {
        setShowPlotForm(true);
        resetPlotForm({ id: '', configuration: {} });
      }}
      layerForm={layerForm}
      plotForm={plotForm}
      layers={layerFields}
      plots={plotFields}
      mapErrors={mapErrorsFromController}
      mapStyleError={mapStyleError}
      onEditLayer={handleEditLayer}
      onDeleteLayer={setDeleteLayer}
      onToggleLayerVisibility={handleToggleVisibility}
      showLayerForm={showLayerForm}
      showPlotForm={showPlotForm}
      onEditPlot={handleEditPlot}
      onDeletePlot={setDeletePlot}
      onTogglePlotVisibility={handleTogglePlotVisibility}
      activeSection={activeSection}
      onClickShowMapInformation={handleClickShowMapInformation}
      onClickShowLayersPlots={handleClickShowLayersPlots}
      isReadOnly={isReadOnly}
      onReorderLayers={(activeKey, overKey) =>
        // eslint-disable-next-line implicit-arrow-linebreak, prettier/prettier
        handleReorderLayers(activeKey, overKey, layerFields, getValues, setValue)}
      onExport={handleOpenExportModal}
      isEditContext={isEditContext}
    />
  );

  const handleSetMapMode = useCallback(
    (mode: string) => {
      if (mode === MAP_MODES.REPORT && initialData?.id) {
        navigate(APP_ROUTES.REPORTS.replace(':mapId', initialData.id));
      } else {
        setCurrentMapMode(mode);
      }
    },
    [navigate, initialData?.id],
  );

  const [trackingState, setTrackingState] = useState<MapTrackingState>({
    isTracking: false,
    currentGPS: null,
    orientation: null,
    errorGPS: null,
    errorOrientation: null,
    bearing: 0,
  });

  const toolbarContent = (
    <MapsFormToolbar
      isSidebarOpen={isSidebarOpen}
      onOpenSidebar={() => setIsSidebarOpen(true)}
      onCancel={onCancel}
      onSave={handleSubmit(handleActualSubmit)}
      actualIsSubmitting={actualIsSubmitting}
      isSubmitDisabled={isSubmitDisabled}
      isReadOnly={isReadOnly}
      onShowCancel={onShowCancel}
      handleSetMapMode={handleSetMapMode}
      currentMapMode={currentMapMode}
      hasLayers={layerFields.length > 0}
      handleValidateFields={handleValidateBeforeSave}
      enable3D={is3DEnabled}
      enableFirstPersonView={isFirstPersonViewEnabled}
      mapId={initialData?.id}
      onTrackingChange={setTrackingState}
      onSummaryClick={handleOpenSummaryDialog}
    />
  );

  const selectedMunicipalities = useWatch({
    control,
    name: 'municipalities',
  });

  const [boundaries, setBoundaries] = useState<GeographicalBoundary[]>([]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const ids = selectedMunicipalities;
      const items = await Promise.all(
        ids.map((id) => apiService.request<MunicipalitiesModel>(`municipalities/${id}`, 'GET')),
      );

      const geoms = items.map((m) => m.geographicalBoundary);

      if (!cancelled) setBoundaries(geoms);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [selectedMunicipalities, apiService]);

  // eslint-disable-next-line prettier/prettier
  const combineBoundary = trackingState.isTracking && trackingState.currentGPS
      ? calculateBoundaryFromPoint(trackingState.currentGPS, 0.25)
      : combineBoundaries(boundaries ?? []);

  useEffect(() => {
    if (!is3DEnabled && currentMapMode === MAP_MODES.THREE_D_VIEW) {
      setCurrentMapMode(MAP_MODES.TWO_D_VIEW);
    }
  }, [is3DEnabled, currentMapMode]);

  const visualizationProps: MapsFormVisualizationProps = {
    id: initialData?.id,
    mapStyle,
    mapRef,
    layers: layerFields as unknown[] as LayerConfig[],
    onMapControllerErrors: handleMapControllerErrors,
    onFeatureClick: handleFeatureClick,
    onMapStyleData,
    currentMapMode,
    onApplyCompareResult: handleApplyCompareResult,
    combineBoundary: { ...combineBoundary, bearing: trackingState.bearing },
    on3DStatusChange: handle3DStatusChange,
    onFirstPersonViewStatusChange: handleFirstPersonViewStatusChange,
  };

  const handleCloseDetailsPanel = () => setProperties(undefined);

  const exportDialogButtons: ButtonConfig[] = [
    {
      text: t('common.cancel'),
      variants: { type: 'tertiary', scope: 'export' },
      onClick: handleCloseExportModal,
    },
    {
      text: isExporting ? t('domains.maps.export.exporting') : t('domains.maps.export.name'),
      variants: { type: 'primary', scope: 'export' },
      type: 'submit',
      form: 'map-export-form',
      modifiers: { disabled: isExporting },
    },
  ];

  const currentPlots: MapPlot[] = getValues('plots');

  return (
    <Box>
      <form data-testid="maps-form">
        <MapsFormLayout
          isSidebarOpen={isSidebarOpen}
          onCloseSidebar={() => setIsSidebarOpen(false)}
          sidebarContent={sidebarContent}
          toolbarContent={toolbarContent}
          VisualizationComponent={MapsFormVisualization}
          visualizationProps={visualizationProps}
          onVisualizationErrors={handleMapControllerErrors}
          properties={properties}
          onCloseDetailsPanel={handleCloseDetailsPanel}
          onFeatureClick={handleFeatureClick}
          currentMapMode={currentMapMode}
          plots={currentPlots}
        />
      </form>
      {itemToDelete && (
        <PVConfirmDeleteWrapper
          open={!!itemToDelete}
          title={t(
            itemToDelete.type === 'layer'
              ? 'domains.maps.delete_title_layer'
              : 'domains.maps.delete_title_plot',
          )}
          content={t(
            itemToDelete.type === 'layer'
              ? 'domains.maps.delete_body_layer'
              : 'domains.maps.delete_body_plot',
          )}
          onCancel={() => setItemToDelete(null)}
          onConfirm={() => {
            if (itemToDelete.type === 'layer') {
              handleDeleteLayer(itemToDelete.item as MapLayer);
            } else if (itemToDelete.type === 'plot') {
              handleDeletePlot(itemToDelete.item as MapPlot);
            }
            setItemToDelete(null);
          }}
          dependencies={itemToDelete.dependencies}
          domain={
            itemToDelete.type === 'layer'
              ? t('delete.dependenciesTable.types.layer')
              : t('delete.dependenciesTable.types.plot')
          }
        />
      )}
      <PVDialog
        open={isExportModalOpen}
        title={t('domains.maps.export.titleMap')}
        content={<MapsExport onSubmit={handleExportSubmit} error={exportError} />}
        buttons={exportDialogButtons}
        onClose={handleCloseExportModal}
        variants={{
          scope: 'export',
        }}
      />
      <MapSummary
        open={isSummaryDialogOpen}
        onClose={handleCloseSummaryDialog}
        mapName={getValues('name')}
        mapStyle={getValues('style_url')}
        mapScope={getValues('scope')}
        plots={currentPlots}
        layers={getValues('layers')}
        municipalities={getValues('municipalities')}
      />
    </Box>
  );
}

MapsForm.defaultProps = {
  initialData: {
    name: '',
    scope: 'PRIVATE',
    description: '',
    map_image: '',
    style_url: '',
    layers: [],
    plots: [],
  },
  onChange: () => {},
};

export function MapsFormAdapter({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
}: Readonly<FormComponentRenderProps<MapsFormData>>): React.ReactElement {
  const [mapStyleInfo, setMapStyleInfo] = useState<MapStyleInfo>({
    fonts: [],
  });

  const onMapStyleData = useCallback(
    (newMapStyleInfo: MapStyleInfo) => {
      setMapStyleInfo(newMapStyleInfo);
    },
    [setMapStyleInfo],
  );

  return (
    <MapsForm
      initialData={initialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isLoading={isLoading}
      onChange={onChange}
      onMapStyleData={onMapStyleData}
      mapStyleInfo={mapStyleInfo}
    />
  );
}

export default MapsForm;
