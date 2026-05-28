// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import AnalyticsOutlinedIcon from '@mui/icons-material/AnalyticsOutlined';
import { Box, IconButton, Tooltip } from '@mui/material';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ArrowBackIcon from '../../../../assets/icons/ArrowLeftIcon';
import DetailsPanel from '../../../../components/DetailsPanel/DetailsPanel';
import { MapError, MapTrackingState } from '../../../../components/Maps/maps.interfaces';
import MapTracking from '../../../../components/Maps/MapTracking';
import PVButton from '../../../../components/PVButton/PVButton';
import { MAP_MODES } from '../../../../config/config.const';
import { useMapLayout } from '../../../../context/MapLayoutContext';
import { MapPlot } from '../../../Plots/utils/shared';
import type { MapsFormVisualizationProps } from '../MapsFormVisualization';

interface MapsFormLayoutProps {
  readonly isSidebarOpen: boolean;
  readonly onCloseSidebar: () => void;
  readonly sidebarContent: React.ReactNode;
  readonly toolbarContent: React.ReactNode;
  readonly VisualizationComponent: React.ComponentType<MapsFormVisualizationProps>;
  readonly visualizationProps: MapsFormVisualizationProps;
  readonly onVisualizationErrors: (errors: MapError[]) => void;
  readonly properties: Record<string, unknown> | undefined;
  readonly onCloseDetailsPanel: () => void;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly currentMapMode: string;
  readonly plots: MapPlot[];
  readonly onTrackingChange: (state: MapTrackingState) => void;
  readonly isEmbedded: boolean;
  readonly isEditable: boolean;
}

function MapsFormLayout({
  isSidebarOpen,
  onCloseSidebar,
  sidebarContent,
  toolbarContent,
  VisualizationComponent,
  visualizationProps,
  onVisualizationErrors,
  properties,
  onCloseDetailsPanel,
  onFeatureClick,
  currentMapMode,
  plots,
  onTrackingChange,
  isEmbedded,
  isEditable,
}: MapsFormLayoutProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';
  const [isCustomPanelOpen, setIsCustomPanelOpen] = useState(false);
  const { setIsMapLayout } = useMapLayout();

  useEffect(() => {
    setIsMapLayout(true);
    return () => setIsMapLayout(false);
  }, [setIsMapLayout]);

  const handleCustomButtonClick = () => {
    setIsCustomPanelOpen(!isCustomPanelOpen);
  };

  const handleClosePanel = () => {
    setIsCustomPanelOpen(false);
    onCloseDetailsPanel();
  };

  const BUTTONS_POSITIONS = {
    location: {
      [MAP_MODES.COMPARE]: { top: '135px', right: '27px' },
      [MAP_MODES.FIRST_PERSON_VIEW]: { top: '10px', right: '10px' },
      default: { top: '105px', right: '10px' },
    },
    plots: {
      [MAP_MODES.COMPARE]: { top: '170px', right: '27px' },
      [MAP_MODES.FIRST_PERSON_VIEW]: { top: '45px', right: '10px' },
      default: { top: '140px', right: '10px' },
    },
  };

  const getPosition = (button: keyof typeof BUTTONS_POSITIONS, mode: string) =>
    BUTTONS_POSITIONS[button][mode] || BUTTONS_POSITIONS[button].default;

  return (
    <Box
      sx={{
        display: 'flex',
        height: isEmbedded ? '100vh' : 'calc(100vh - 161px)',
        width: '100%',
        minWidth: 0,
        position: 'relative',
      }}
    >
      {isSidebarOpen && currentMapMode !== MAP_MODES.COMPARE && (
        <Box sx={{ display: 'flex', flexDirection: 'column', marginRight: '8px' }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              height: '52px',
              minHeight: '52px',
              maxHeight: '52px',
            }}
          >
            <PVButton variants={{ type: 'primary', scope: 'map' }} onClick={onCloseSidebar}>
              <ArrowBackIcon />
              {t(`${TRANSLATION_PREFIX}.close`)}
            </PVButton>
          </Box>
          <Box
            sx={{
              minWidth: '100px',
              maxWidth: { xs: '150px', sm: '250px', md: '380px' },
              width: { xs: '150px', sm: '250px', md: '320px', lg: '380px' },
              overflowY: 'auto',
              padding: '0px 8px 0px 16px',
              position: 'relative',
              backgroundColor: '#ffffffff',
              '&::-webkit-scrollbar': { width: '7px' },
              '&::-webkit-scrollbar-track': { background: '#f1f1f1', borderRadius: '6px' },
              '&::-webkit-scrollbar-thumb': {
                background: '#c1c1c1',
                borderRadius: '6px',
                '&:hover': { background: '#a8a8a8' },
              },
            }}
          >
            <Box sx={{ marginBottom: '8px' }}>{sidebarContent}</Box>
          </Box>
        </Box>
      )}
      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', borderRadius: '20px' }}>
        <Box sx={{ width: '100%', zIndex: 10 }}>{toolbarContent}</Box>
        <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'row' }}>
          <Box sx={{ flexGrow: 1, minWidth: 0, height: '100%' }}>
            <Box sx={{ height: '100%', position: 'relative' }}>
              <VisualizationComponent
                id={visualizationProps.id}
                mapStyle={visualizationProps.mapStyle}
                mapRef={visualizationProps.mapRef}
                layers={visualizationProps.layers}
                onMapControllerErrors={onVisualizationErrors}
                onBatchData={visualizationProps.onBatchData}
                onFeatureClick={onFeatureClick}
                onMapStyleData={visualizationProps.onMapStyleData}
                currentMapMode={currentMapMode}
                onApplyCompareResult={visualizationProps.onApplyCompareResult}
                combineBoundary={visualizationProps.combineBoundary}
                on3DStatusChange={visualizationProps.on3DStatusChange}
                onFirstPersonViewStatusChange={visualizationProps.onFirstPersonViewStatusChange}
              />
              <Box
                sx={{
                  position: 'absolute',
                  ...getPosition('location', currentMapMode),
                  zIndex: 1000,
                  pointerEvents: 'auto',
                }}
              >
                <MapTracking onTrackingChange={onTrackingChange} />
              </Box>
              {plots.length > 0 && (
                <Box
                  sx={{
                    position: 'absolute',
                    ...getPosition('plots', currentMapMode),
                    zIndex: 1000,
                    pointerEvents: 'auto',
                  }}
                >
                  <Tooltip title={t('maps.plots')} arrow>
                    <IconButton
                      aria-label="show plots"
                      onClick={handleCustomButtonClick}
                      sx={{
                        bgcolor: 'white',
                        borderRadius: '4px',
                        padding: '4.5px',
                        '&:hover': { backgroundColor: '#e9e8e8ff' },
                      }}
                    >
                      <AnalyticsOutlinedIcon fontSize="small" sx={{ color: 'black' }} />
                    </IconButton>
                  </Tooltip>
                </Box>
              )}
            </Box>
          </Box>
          {(properties !== undefined || isCustomPanelOpen) && (
            <Box>
              <DetailsPanel
                properties={properties ?? {}}
                plots={plots}
                onClose={handleClosePanel}
                isEditable={isEditable}
              />
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}

MapsFormLayout.defaultProps = {
  onFeatureClick: undefined,
};

export default MapsFormLayout;
