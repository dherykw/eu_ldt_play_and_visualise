// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { Box, useMediaQuery, useTheme } from '@mui/material';
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { MapRef } from 'react-map-gl/maplibre';
import { useNavigate } from 'react-router-dom';
import { FormComponentRenderProps } from '../../../components/Forms/FormManager';
import UnsavedChangesGuard from '../../../components/Forms/UnsavedChangesGuard';
import {
  LayerConfig,
  MapBatchData,
  MapError,
  MapStyleInfo,
  MapTrackingState,
} from '../../../components/Maps/maps.interfaces';
import PublishDialog from '../../../components/Publish/PublishDialog';
import { useBatchExecutions } from '../../../components/PVBatchGeneral/BatchExecutionsContext';
import { useBatchPlot } from '../../../components/PVBatchGeneral/BatchPlotContext';
import PVSnackbar from '../../../components/PVSnackbar/PVSnackbar';
import { MAP_MODES } from '../../../config/config.const';
import { APP_ROUTES } from '../../../config/routes.const';
import { useHasExtension } from '../../../extensions/DeploymentExtensions';
import { useActiveSession } from '../../../context/ActiveSessionContext';
import { ApiServiceContext } from '../../../context/ApiServiceContext';
import { useReadOnly } from '../../../context/ReadOnlyContext';
import { useMapExport } from '../../../hooks/useMapExport';
import { DEFAULT_EXPORT_CONFIG, usePublish } from '../../../hooks/usePublish';
import { MapPlot, MapsFormData } from '../../../models/maps.model';
import { MunicipalitiesModel } from '../../../models/municipalities.model';
import { IApiService } from '../../../services/api/IApiService';
import { applyLayerComparisonResult } from '../../../utils/mapLayerUtils';
import { useDependencyCheck } from '../hooks/useDependencyCheck';
import { useMapFormUI } from '../hooks/useMapFormUI';
import { useMapLayers } from '../hooks/useMapLayers';
import { useMapMainForm } from '../hooks/useMapMainForm';
import { useMapPlots } from '../hooks/useMapPlots';
import { useMapViewModes } from '../hooks/useMapViewModes';
import { useMunicipalityBoundaries } from '../hooks/useMunicipalityBoundaries';
import MapsFormLayer from './layers/MapsFormLayer';
import { LayerFormProps, MapsFormProps, PlotFormProps } from './MapsForm.types';
import { MapsFormDeleteDialog } from './MapsFormDeleteDialog';
import { MapsFormExportDialog } from './MapsFormExportDialog';
import MapsFormGeneral from './MapsFormGeneral';
import MapsFormLayout from './MapsFormLayout/MapsFormLayout';
import MapsFormPlot from './MapsFormPlot';
import { MapsFormSummaryDialog } from './MapsFormSummaryDialog';
import MapsFormToolbar from './MapsFormToolbar';
import type { MapsFormVisualizationProps } from './MapsFormVisualization';
import MapsFormVisualization from './MapsFormVisualization';

function renderLayerForm(props: LayerFormProps): React.ReactElement | null {
  const {
    showLayerForm,
    layerControl,
    setLayerValue,
    handleCancelLayer,
    handleLayerFormSubmit,
    validateLayerName,
    validateLayerKey,
    mapStyleInfo,
  } = props;

  if (!showLayerForm) return null;
  return (
    <MapsFormLayer
      onCancel={handleCancelLayer}
      control={layerControl}
      setValue={setLayerValue}
      onSubmit={handleLayerFormSubmit}
      validateName={validateLayerName}
      validateKey={validateLayerKey}
      mapStyleInfo={mapStyleInfo}
    />
  );
}

function renderPlotForm(props: PlotFormProps): React.ReactElement | null {
  const {
    showPlotForm,
    plotControl,
    hasPlotChanges,
    isPlotFormValid,
    handleCancelPlot,
    handlePlotFormSubmit,
    selectedPlotIds,
  } = props;

  if (!showPlotForm) return null;
  return (
    <MapsFormPlot
      onCancel={handleCancelPlot}
      control={plotControl}
      hasChanges={hasPlotChanges}
      isValid={isPlotFormValid}
      onSubmit={handlePlotFormSubmit}
      selectedPlotIds={selectedPlotIds}
    />
  );
}

function MapsForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
  onMapStyleData,
  mapStyleInfo,
}: Readonly<MapsFormProps>): React.ReactElement {
  const theme = useTheme();

  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'lg'));

  const { t } = useTranslation();

  const apiService: IApiService = useContext(ApiServiceContext)!;
  const mapRef = useRef<MapRef | null>(null);
  const [mapErrorsFromController, setMapErrorsFromController] = useState<MapError[]>([]);
  const [batchDataFromController, setBatchDataFromController] = useState<MapBatchData[]>([]);

  const { isReadOnly, setIsReadOnly, isEmbedded } = useReadOnly();
  const reporting = useHasExtension('reporting');
  const { user } = useActiveSession();
  const isUserLoggedIn = !!user;
  const isUserLoggedInAndHasRole = !!(
    user?.roles &&
    (user.roles.includes('Admin') || user.roles.includes('Technician'))
  );
  const isEditable = isUserLoggedIn && initialData?.actions?.readOnly === false;

  const navigate = useNavigate();

  const {
    isSidebarOpen,
    openSidebar,
    closeSidebar,
    expandedSections,
    toggleSection,
    activeSection,
    showMapInformation,
    showLayersPlots,
    isSummaryDialogOpen,
    openSummaryDialog,
    closeSummaryDialog,
    featureProperties,
    handleFeatureClick,
    closeDetailsPanel,
  } = useMapFormUI({ isReadOnly });

  const {
    control,
    getValues,
    setValue,
    trigger,
    isSubmitting,
    validateName,
    isSubmitDisabled,
    handleFormSubmit,
    isDirty,
    ErrorUniqueSnackbar,
  } = useMapMainForm({
    initialData,
    onChange,
    onSubmit,
    isLoading,
    apiService,
    t,
  });

  const { selectedExecution, selectedExecutions, setSelectedExecutions } = useBatchExecutions();

  const {
    isExporting,
    exportError,
    isExportModalOpen,
    onlyLayers,
    handleExportSubmit,
    openExportModal: handleOpenExportModal,
    closeExportModal: handleCloseExportModal,
  } = useMapExport({
    mapId: initialData?.id,
    apiService,
    getVisibleLayers: () => getValues('layers'),
    selectedExecutions,
  });

  const [publishSuccessMessage, setPublishSuccessMessage] = useState<string | null>(null);

  const {
    isPublishing,
    publishError,
    isPublishModalOpen,
    categories,
    loadingCategories,
    handlePublishSubmit,
    openPublishModal: handleOpenPublishModal,
    closePublishModal: handleClosePublishModal,
  } = usePublish({
    resourceType: 'maps',
    resourceId: initialData?.id,
    apiService,
    exportConfig: { ...DEFAULT_EXPORT_CONFIG, layers: onlyLayers },
    onSuccess: () => setPublishSuccessMessage(t('common.publish.success')),
  });

  React.useEffect(() => {
    if (publishSuccessMessage) {
      const timer = setTimeout(() => setPublishSuccessMessage(null), 6000);
      return () => clearTimeout(timer);
    }
  }, [publishSuccessMessage]);

  const disableExportButton: boolean = !isReadOnly || onlyLayers.length === 0;

  const handleValidateBeforeSave = async (): Promise<boolean> => {
    const validationResult = await trigger();
    return validationResult;
  };

  const {
    layerFields,
    showLayerForm,
    layerControl,
    is3DEnabled,
    setIs3DEnabled,
    handleAddLayer,
    handleEditLayer,
    handleDeleteLayer,
    handleToggleVisibility,
    handleReorder,
    handleCancelLayer,
    handleLayerFormSubmit,
    validateLayerName,
    validateLayerKey,
    setLayerValue,
  } = useMapLayers({
    control,
    getValues,
    setValue,
    t,
  });

  const batchRestoredRef = useRef(false);

  useEffect(() => {
    if (batchRestoredRef.current) return;
    if (batchDataFromController.length === 0) return;

    const layersWithBatch = layerFields.filter((l) => l.configuration.batchExecutionId);
    if (layersWithBatch.length === 0) return;

    const executions: Record<string, string> = {};
    for (const layer of layersWithBatch) {
      const { batchExecutionId } = layer.configuration;
      if (batchExecutionId) {
        executions[layer.id] = batchExecutionId;
      }
    }

    if (Object.keys(executions).length === 0) return;

    batchRestoredRef.current = true;
    setSelectedExecutions(executions);
  }, [batchDataFromController, layerFields, setSelectedExecutions]);

  useEffect(() => {
    if (!selectedExecution) return;

    const index = layerFields.findIndex((l) => l.id === selectedExecution.layerId);
    if (index < 0) return;

    const current = layerFields[index];
    if (current.configuration.batchExecutionId === selectedExecution.executionId) return;

    setValue(`layers.${index}.configuration.batchExecutionId`, selectedExecution.executionId, {
      shouldDirty: true,
    });
  }, [selectedExecution, layerFields, setValue]);

  const {
    currentMapMode,
    isFirstPersonViewEnabled,
    setMapMode: handleSetMapMode,
    handle3DStatusChange,
    handleFirstPersonViewStatusChange,
  } = useMapViewModes({
    mapId: initialData?.id,
    is3DEnabled,
    setIs3DEnabled,
    navigate,
  });

  const {
    plotFields,
    showPlotForm,
    plotControl,
    isPlotFormValid,
    hasPlotChanges,
    handleAddPlot,
    handleEditPlot,
    handleDeletePlot: handleDeletePlotDirect,
    handleToggleVisibility: handleTogglePlotVisibility,
    handlePlotFormSubmit,
    handleCancelPlot,
    selectedPlotIds,
  } = useMapPlots({
    control,
    getValues,
    setValue,
    apiService,
  });

  const { plotExecutions, setPlotExecution } = useBatchPlot();

  const plotBatchRestoredRef = useRef(false);

  useEffect(() => {
    if (plotBatchRestoredRef.current) return;
    const plotsWithBatch = plotFields.filter((p) => p.configuration.batchExecutionId);
    if (plotsWithBatch.length === 0) return;

    for (const plot of plotsWithBatch) {
      if (plot.configuration.batchExecutionId) {
        setPlotExecution(plot.id, plot.configuration.batchExecutionId);
      }
    }
    plotBatchRestoredRef.current = true;
  }, [plotFields, setPlotExecution]);

  useEffect(() => {
    plotExecutions.forEach((pe) => {
      const index = plotFields.findIndex((p) => p.id === pe.plotId);
      if (index < 0) return;
      const current = plotFields[index];
      if (current.configuration.batchExecutionId === pe.executionId) return;
      setValue(`plots.${index}.configuration.batchExecutionId`, pe.executionId, {
        shouldDirty: true,
      });
    });
  }, [plotExecutions, plotFields, setValue]);

  const onShowCancel = () => {
    navigate(APP_ROUTES.MAPS_VISUALISATION);
  };

  const handleSwitchToEdit = useCallback(() => {
    setIsReadOnly(false);
  }, [setIsReadOnly]);

  const handleMapControllerErrors = useCallback(
    (errors: MapError[]) => {
      setMapErrorsFromController(errors);
    },
    [setMapErrorsFromController],
  );

  const handleBatchData = useCallback(
    (data: MapBatchData[]) => {
      setBatchDataFromController(data);
    },
    [setBatchDataFromController],
  );

  const currentStyle = useWatch({
    control,
    name: 'style_url',
  });

  const mapStyle = currentStyle ?? undefined;

  const layerForm = renderLayerForm({
    showLayerForm,
    layerControl,
    setLayerValue,
    handleCancelLayer,
    handleLayerFormSubmit,
    validateLayerName,
    validateLayerKey,
    mapStyleInfo,
  });

  const plotForm = renderPlotForm({
    showPlotForm,
    plotControl,
    hasPlotChanges,
    isPlotFormValid,
    handleCancelPlot,
    handlePlotFormSubmit,
    selectedPlotIds,
  });

  const handleDeletePlot = (plot: MapPlot) => {
    handleDeletePlotDirect(plot);
  };

  const { itemToDelete, checkAndDeleteLayer, checkAndDeletePlot, confirmDelete, cancelDelete } =
    useDependencyCheck({
      mapId: initialData?.id,
      apiService,
      onConfirmDeleteLayer: handleDeleteLayer,
      onConfirmDeletePlot: handleDeletePlot,
    });

  const handleApplyCompareResult = useCallback(
    (layersFromCompare: LayerConfig[]) => {
      const currentLayers = getValues('layers') ?? [];
      const updatedLayers = applyLayerComparisonResult(layersFromCompare, currentLayers);
      setValue('layers', updatedLayers, { shouldDirty: true });
    },
    [getValues, setValue],
  );

  const mapStyleError = useMemo(
    () => mapErrorsFromController.find((error) => error.id === 'map-style-fetch-error'),
    [mapErrorsFromController],
  );

  const readOnlyMunicipalityNames = useMemo(() => {
    if (!initialData?.municipalities) return undefined;
    return (initialData.municipalities as unknown as Array<{ name?: string }>)
      .filter((m) => typeof m === 'object' && m?.name)
      .map((m) => m.name!);
  }, [initialData?.municipalities]);

  const readOnlyStyleName = useMemo(() => {
    return (initialData as unknown as { style_url_name?: string })?.style_url_name;
  }, [initialData]);

  const readOnlyRestrictedRead = useMemo(() => {
    return initialData?.restricted_read;
  }, [initialData?.restricted_read]);

  const readOnlyRestrictedWrite = useMemo(() => {
    return initialData?.restricted_write;
  }, [initialData?.restricted_write]);

  const sidebarContent = (
    <MapsFormGeneral
      control={control}
      validateName={validateName}
      expandedSections={expandedSections}
      onToggleSection={toggleSection}
      onAddLayer={handleAddLayer}
      onAddPlot={handleAddPlot}
      layerForm={layerForm}
      plotForm={plotForm}
      layers={layerFields}
      plots={plotFields}
      mapErrors={mapErrorsFromController}
      mapStyleError={mapStyleError}
      onEditLayer={handleEditLayer}
      onDeleteLayer={checkAndDeleteLayer}
      onToggleLayerVisibility={handleToggleVisibility}
      showLayerForm={showLayerForm}
      showPlotForm={showPlotForm}
      onEditPlot={handleEditPlot}
      onDeletePlot={checkAndDeletePlot}
      onTogglePlotVisibility={handleTogglePlotVisibility}
      activeSection={activeSection}
      onClickShowMapInformation={showMapInformation}
      onClickShowLayersPlots={showLayersPlots}
      isReadOnly={isReadOnly}
      onReorderLayers={handleReorder}
      onExport={handleOpenExportModal}
      onPublish={handleOpenPublishModal}
      onEdit={handleSwitchToEdit}
      onSummaryClick={openSummaryDialog}
      showReports={reporting}
      onReports={() => handleSetMapMode(MAP_MODES.REPORT)}
      disableExportButton={disableExportButton}
      isTablet={isTablet}
      readOnlyMunicipalityNames={readOnlyMunicipalityNames}
      readOnlyStyleName={readOnlyStyleName}
      readOnlyRestrictedRead={readOnlyRestrictedRead}
      readOnlyRestrictedWrite={readOnlyRestrictedWrite}
      isEditable={isEditable}
      batchData={batchDataFromController}
    />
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
      onOpenSidebar={openSidebar}
      onCancel={onCancel}
      onSave={handleFormSubmit}
      actualIsSubmitting={isSubmitting}
      isSubmitDisabled={isSubmitDisabled}
      isReadOnly={isReadOnly}
      isEmbedded={isEmbedded}
      onShowCancel={onShowCancel}
      handleSetMapMode={handleSetMapMode}
      currentMapMode={currentMapMode}
      hasLayers={layerFields.length > 0}
      handleValidateFields={handleValidateBeforeSave}
      enable3D={is3DEnabled}
      enableFirstPersonView={isFirstPersonViewEnabled}
      mapId={initialData?.id}
      onSummaryClick={openSummaryDialog}
      isTablet={isTablet}
      allowReports={reporting && initialData?.actions?.reports}
    />
  );

  const selectedMunicipalities = useWatch({
    control,
    name: 'municipalities',
  });

  const isReadOnlyMode = !!(initialData as { actions?: { readOnly?: boolean } })?.actions?.readOnly;

  const initialMunicipalitiesData = useMemo(() => {
    const municipalities = initialData?.municipalities;
    if (!municipalities?.length) return undefined;
    return municipalities as unknown as MunicipalitiesModel[];
  }, [initialData?.municipalities]);

  const selectedMunicipalityIds = useMemo(
    () =>
      selectedMunicipalities?.map((m: string | { id: string }) =>
        typeof m === 'string' ? m : m.id,
      ) ?? [],
    [selectedMunicipalities],
  );

  const { combinedBoundary } = useMunicipalityBoundaries({
    selectedMunicipalities: selectedMunicipalityIds,
    apiService,
    trackingState,
    disableFetch: isReadOnlyMode,
    initialMunicipalities: initialMunicipalitiesData,
  });

  const visualizationProps: MapsFormVisualizationProps = useMemo(
    () => ({
      id: initialData?.id,
      mapStyle,
      mapRef,
      layers: layerFields as unknown[] as LayerConfig[],
      onMapControllerErrors: handleMapControllerErrors,
      onBatchData: handleBatchData,
      onFeatureClick: handleFeatureClick,
      onMapStyleData,
      currentMapMode,
      onApplyCompareResult: handleApplyCompareResult,
      combineBoundary: combinedBoundary,
      on3DStatusChange: handle3DStatusChange,
      onFirstPersonViewStatusChange: handleFirstPersonViewStatusChange,
    }),
    [
      initialData?.id,
      mapStyle,
      mapRef,
      layerFields,
      handleMapControllerErrors,
      handleBatchData,
      handleFeatureClick,
      onMapStyleData,
      currentMapMode,
      handleApplyCompareResult,
      combinedBoundary,
      handle3DStatusChange,
      handleFirstPersonViewStatusChange,
    ],
  );

  const currentPlots: MapPlot[] = getValues('plots');

  return (
    <Box>
      <ErrorUniqueSnackbar />
      {publishSuccessMessage && <PVSnackbar severity="success" message={publishSuccessMessage} />}
      <form data-testid="maps-form">
        <MapsFormLayout
          isSidebarOpen={isSidebarOpen}
          onCloseSidebar={closeSidebar}
          sidebarContent={sidebarContent}
          toolbarContent={toolbarContent}
          VisualizationComponent={MapsFormVisualization}
          visualizationProps={visualizationProps}
          onVisualizationErrors={handleMapControllerErrors}
          properties={featureProperties}
          onCloseDetailsPanel={closeDetailsPanel}
          onFeatureClick={handleFeatureClick}
          currentMapMode={currentMapMode}
          plots={currentPlots}
          onTrackingChange={setTrackingState}
          isEmbedded={isEmbedded}
          isEditable={isEditable}
        />
      </form>
      <MapsFormDeleteDialog
        itemToDelete={itemToDelete}
        onCancel={cancelDelete}
        onConfirm={confirmDelete}
      />
      <MapsFormExportDialog
        isOpen={isExportModalOpen}
        isExporting={isExporting}
        exportError={exportError}
        onSubmit={handleExportSubmit}
        onClose={handleCloseExportModal}
      />
      <PublishDialog
        resourceType="maps"
        isOpen={isPublishModalOpen}
        isPublishing={isPublishing}
        publishError={publishError}
        onSubmit={handlePublishSubmit}
        onClose={handleClosePublishModal}
        initialName={getValues('name')}
        initialDescription={getValues('description')}
        categories={categories}
        loadingCategories={loadingCategories}
      />
      <MapsFormSummaryDialog
        isOpen={isSummaryDialogOpen}
        onClose={closeSummaryDialog}
        mapName={getValues('name')}
        mapStyleId={getValues('style_url') ?? ''}
        mapStyleName={readOnlyStyleName ?? ''}
        mapScope={getValues('scope')}
        plots={currentPlots}
        layers={getValues('layers')}
        municipalities={(initialData?.municipalities ?? []) as unknown as MunicipalitiesModel[]}
        isUserLoggedInAndHasRole={isUserLoggedInAndHasRole}
      />
      <UnsavedChangesGuard isDirty={isDirty && !isReadOnly} />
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
