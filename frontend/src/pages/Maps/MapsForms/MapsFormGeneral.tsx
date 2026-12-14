// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import CreateOutlinedIcon from '@mui/icons-material/CreateOutlined';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import InfoOutlineIcon from '@mui/icons-material/InfoOutline';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import { Box, IconButton, Tooltip, Typography, useTheme } from '@mui/material';
import React from 'react';
import { Control, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { BaseMapFormProps, MapBatchData, MapError } from '../../../components/Maps/maps.interfaces';
import PVActionsMenu from '../../../components/PVDataGrid/PVActionsMenu';
import { MapLayer, MapPlot, MapsFormData } from '../../../models/maps.model';
import MapsFormListItem from './MapsFormListItem';
import MapsFormMap from './MapsFormMap';

export interface MapsFormGeneralProps extends BaseMapFormProps {
  readonly control: Control<MapsFormData>;
  readonly onReorderLayers?: (activeId: string, overId?: string) => void;
  readonly mapStyleError?: MapError;
  readonly activeSection: 'map' | 'layersPlots';
  readonly onClickShowMapInformation?: () => void;
  readonly onClickShowLayersPlots?: () => void;
  readonly onExport?: () => void;
  readonly onPublish?: () => void;
  readonly onEdit?: () => void;
  readonly onSummaryClick?: () => void;
  readonly onReports?: () => void;
  readonly showReports?: boolean;
  readonly disableExportButton: boolean;
  readonly isTablet: boolean;
  readonly readOnlyMunicipalityNames?: string[];
  readonly readOnlyStyleName?: string;
  readonly readOnlyRestrictedRead?: string[];
  readonly readOnlyRestrictedWrite?: string[];
  readonly isEditable?: boolean;
  readonly batchData?: MapBatchData[];
}

function MapsFormGeneral({
  control,
  validateName,
  expandedSections,
  onToggleSection,
  onAddLayer,
  isTablet,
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
  onPublish,
  onEdit,
  onSummaryClick,
  onReports,
  showReports = true,
  disableExportButton,
  onEditPlot,
  onDeletePlot,
  onTogglePlotVisibility,
  readOnlyMunicipalityNames,
  readOnlyStyleName,
  readOnlyRestrictedRead,
  readOnlyRestrictedWrite,
  isEditable,
  batchData,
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
        {isReadOnly && isEditable && (
          <Tooltip title={t('common.edit')}>
            <IconButton aria-label="Edit map" onClick={onEdit} data-testid="edit-map-button">
              <CreateOutlinedIcon sx={{ color: '#21272A' }} />
            </IconButton>
          </Tooltip>
        )}
        {isTablet ? (
          <Tooltip title={t('common.actions')}>
            <div>
              <PVActionsMenu<{ id: string }>
                record={{ id: 'map-actions' }}
                actions={[
                  ...(showReports ? [{
                    label: t('domains.maps.buttons.reports'),
                    icon: AssignmentOutlinedIcon,
                    onClick: () => onReports?.(),
                  }] : []),
                  {
                    label: t(`domains.maps.buttons.summary`),
                    icon: InfoOutlineIcon,
                    onClick: () => onSummaryClick?.(),
                  },
                  {
                    label: t('domains.maps.export.name'),
                    icon: FileUploadOutlinedIcon,
                    onClick: () => onExport?.(),
                    disabled: !isReadOnly,
                  },
                  ...(isReadOnly && isEditable
                    ? [
                        {
                          label: t('common.publish.button'),
                          icon: CloudUploadOutlinedIcon,
                          onClick: () => onPublish?.(),
                          disabled: disableExportButton,
                        },
                      ]
                    : []),
                ]}
                flexWidth
              />
            </div>
          </Tooltip>
        ) : (
          <>
            {isReadOnly && isEditable && (
              <Tooltip title={t('common.publish.button')}>
                <span>
                  <IconButton
                    aria-label="Publish map"
                    onClick={onPublish}
                    data-testid="publish-map-button"
                    disabled={disableExportButton}
                    sx={{ color: '#21272A', '&.Mui-disabled': { color: 'action.disabled' } }}
                  >
                    <CloudUploadOutlinedIcon />
                  </IconButton>
                </span>
              </Tooltip>
            )}
            <Tooltip title={t('domains.maps.export.name')}>
              <span>
                <IconButton
                  aria-label="Export map"
                  onClick={onExport}
                  data-testid="export-map-button"
                  disabled={disableExportButton}
                  sx={{ color: '#21272A', '&.Mui-disabled': { color: 'action.disabled' } }}
                >
                  <FileUploadOutlinedIcon />
                </IconButton>
              </span>
            </Tooltip>
          </>
        )}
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
          readOnlyMunicipalityNames={readOnlyMunicipalityNames}
          readOnlyStyleName={readOnlyStyleName}
          readOnlyRestrictedRead={readOnlyRestrictedRead}
          readOnlyRestrictedWrite={readOnlyRestrictedWrite}
        />
      )}

      {showLayersPlots && (
        <>
          <MapsFormListItem
            data-testid="maps-form-item-layers"
            title={t(`${TRANSLATION_PREFIX}.sections.layersInformation`)}
            titleButton={t('common.add')}
            items={layers}
            expanded={expandedSections.layers}
            onToggle={() => onToggleSection('layers')}
            onAdd={onAddLayer}
            form={layerForm}
            errors={mapErrors}
            batchData={batchData}
            onEditItem={(item) => onEditLayer(item as MapLayer)}
            onDeleteItem={(item) => onDeleteLayer(item as MapLayer)}
            onToggleVisibility={(item) => onToggleLayerVisibility(item as MapLayer)}
            showAddButton={!showLayerForm}
            isReadOnly={isReadOnly}
            onReorder={onReorderLayers}
          />
          <MapsFormListItem
            data-testid="maps-form-item-plots"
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

MapsFormGeneral.defaultProps = {
  mapStyleError: undefined,
  onReorderLayers: undefined,
  onExport: undefined,
  onPublish: undefined,
  onEdit: undefined,
  onSummaryClick: undefined,
  onReports: undefined,
  batchData: undefined,
};

export default MapsFormGeneral;
