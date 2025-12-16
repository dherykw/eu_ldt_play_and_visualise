// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import IosShareIcon from '@mui/icons-material/IosShare';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import { Box, IconButton, Typography, useTheme } from '@mui/material';
import React from 'react';
import { Control, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import '../../../assets/styles/components.scss';
import { BaseMapFormProps, MapError } from '../../../components/Maps/maps.interfaces';
import { MapLayer, MapPlot, MapsFormData } from '../../../models/maps.model';
import MapsFormListItem from './MapsFormListItem';
import { FormMapComponentRenderProps } from './MapsFormManager';
import MapsFormMap from './MapsFormMap';

export interface MapsFormGeneralProps extends BaseMapFormProps {
  readonly control: Control<MapsFormData>;
  readonly onReorderLayers?: (activeId: string, overId?: string) => void;
  readonly mapStyleError?: MapError;
  readonly activeSection: 'map' | 'layersPlots';
  readonly onClickShowMapInformation?: () => void;
  readonly onClickShowLayersPlots?: () => void;
  readonly onExport?: () => void;
  readonly isEditContext: boolean;
}

function MapsFormGeneral({
  control,
  validateName,
  expandedSections,
  onToggleSection,
  onAddLayer,
  onAddPlot,
  layerForm,
  plotForm,
  layers,
  plots,
  mapErrors,
  onEditLayer,
  onDeleteLayer,
  onToggleLayerVisibility,
  showLayerForm,
  showPlotForm,
  isReadOnly,
  onReorderLayers,
  mapStyleError,
  activeSection,
  onClickShowMapInformation,
  onClickShowLayersPlots,
  onExport,
  isEditContext,
  onEditPlot,
  onDeletePlot,
  onTogglePlotVisibility,
}: Readonly<MapsFormGeneralProps>): React.ReactElement {
  const { t } = useTranslation();
  const theme = useTheme();
  const TRANSLATION_PREFIX = 'domains.maps';
  const mapName = useWatch({ control, name: 'name' });

  const showMapInformation = activeSection === 'map';
  const showLayersPlots = activeSection === 'layersPlots';

  return (
    <Box data-testid="map-form" display="flex" flexDirection="column" gap={2}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0px',
        }}
      >
        <Typography
          sx={{
            ...theme.typography.titleMedium,
            fontWeight: 700,
            color: '#21272A',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            flex: 1,
            marginRight: '16px',
            cursor: 'pointer',
          }}
          title={mapName}
          data-testid="map-name-display"
        >
          {mapName}
        </Typography>
        <IconButton
          aria-label="Export map"
          onClick={onExport}
          data-testid="export-map-button"
          disabled={!isEditContext}
        >
          <IosShareIcon />
        </IconButton>
      </Box>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'row',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          backgroundColor: '#ffffff',
          paddingBottom: '8px',
        }}
      >
        <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', flexDirection: 'column' }}>
          <IconButton
            aria-label="Map"
            onClick={onClickShowMapInformation}
            data-testid="map-information-button"
          >
            <MapOutlinedIcon />
          </IconButton>
          <Box
            sx={{
              width: '100%',
              borderBottom: showMapInformation ? '2px solid #004494' : '1px solid #C4C9CF',
            }}
          />
        </Box>
        <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', flexDirection: 'column' }}>
          <IconButton
            aria-label="Layer"
            onClick={onClickShowLayersPlots}
            data-testid="layers-plots-button"
          >
            <LayersOutlinedIcon />
          </IconButton>
          <Box
            sx={{
              width: '100%',
              borderBottom: showLayersPlots ? '2px solid #004494' : '1px solid #C4C9CF',
            }}
          />
        </Box>
      </Box>
      {showMapInformation && (
        <MapsFormMap
          control={control}
          validateName={validateName}
          isReadOnly={isReadOnly}
          mapStyleError={mapStyleError}
        />
      )}

      {showLayersPlots && (
        <>
          <MapsFormListItem
            data-testId="maps-form-item-layers"
            title={t(`${TRANSLATION_PREFIX}.sections.layersInformation`)}
            titleButton={t('common.add')}
            items={layers}
            expanded={expandedSections.layers}
            onToggle={() => onToggleSection('layers')}
            onAdd={onAddLayer}
            form={layerForm}
            errors={mapErrors}
            onEditItem={(item) => onEditLayer(item as MapLayer)}
            onDeleteItem={(item) => onDeleteLayer(item as MapLayer)}
            onToggleVisibility={(item) => onToggleLayerVisibility(item as MapLayer)}
            showAddButton={!showLayerForm}
            isReadOnly={isReadOnly}
            onReorder={onReorderLayers}
          />
          <MapsFormListItem
            data-testId="maps-form-item-plots"
            title={t(`${TRANSLATION_PREFIX}.sections.plotsInformation`)}
            titleButton={t('common.add')}
            items={plots}
            expanded={expandedSections.plots}
            onToggle={() => onToggleSection('plots')}
            onAdd={onAddPlot}
            form={plotForm}
            errors={mapErrors}
            onEditItem={onEditPlot ? (item) => onEditPlot(item as MapPlot) : undefined}
            onDeleteItem={onDeletePlot ? (item) => onDeletePlot(item as MapPlot) : undefined}
            onToggleVisibility={
              onTogglePlotVisibility ? (item) => onTogglePlotVisibility(item as MapPlot) : undefined
            }
            showAddButton={!showPlotForm}
            isReadOnly={isReadOnly}
            onReorder={onReorderLayers}
          />
        </>
      )}
    </Box>
  );
}

export function MapsFormGeneralAdapter({
  control,
  validateName,
  expandedSections,
  onToggleSection,
  onAddLayer,
  onAddPlot,
  layerForm,
  plotForm,
  layers,
  plots,
  mapErrors,
  onEditLayer,
  onDeleteLayer,
  onToggleLayerVisibility,
  showLayerForm,
  showPlotForm,
  isReadOnly,
  onReorderLayers,
  isEditContext,
}: Readonly<FormMapComponentRenderProps<MapsFormData>>): React.ReactElement {
  return (
    <MapsFormGeneral
      control={control}
      validateName={validateName}
      expandedSections={expandedSections}
      onToggleSection={onToggleSection}
      onAddLayer={onAddLayer}
      onAddPlot={onAddPlot}
      layerForm={layerForm}
      plotForm={plotForm}
      layers={layers}
      plots={plots}
      mapErrors={mapErrors}
      onEditLayer={onEditLayer}
      onDeleteLayer={onDeleteLayer}
      onToggleLayerVisibility={onToggleLayerVisibility}
      showLayerForm={showLayerForm}
      showPlotForm={showPlotForm}
      isReadOnly={isReadOnly}
      onReorderLayers={onReorderLayers}
      activeSection="map"
      isEditContext={isEditContext}
    />
  );
}

MapsFormGeneral.defaultProps = {
  mapStyleError: undefined,
  onReorderLayers: undefined,
  onExport: undefined,
};

export default MapsFormGeneral;
